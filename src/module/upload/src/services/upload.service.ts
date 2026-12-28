import type { PrivateFileStore } from "@timestate/module-private-files";
import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { randomUUID } from "node:crypto";

import { createObjectStorageService } from "@timestate/feature-object-storage";
import { recordNotification } from "@timestate/module-notifications";
import {
  createPrivateFileService,
  defaultPrivateFileUploadPolicy,
  privateFilesRepository as files,
  type PrivateFilesExecutor,
  supportedDeclaredFile,
  validateStatementFormat,
} from "@timestate/module-private-files";
import { maxInlineBytes } from "@timestate/module-private-files/schemas";
import { sha256Hex } from "@timestate/packages-crypto";
import { failed, success } from "@timestate/packages-errors";

import { uploadRepository as repo, toUpload } from "../repositories/upload.repository.js";
import {
  type ChunkBody,
  chunkMaxBytes,
  type InitiateBody,
  type UploadFilter,
} from "../schema/upload.schema.js";

const owner = (ctx: TimestateRpcContext) => {
  if (!ctx.user) throw new Error("Authenticated user required");
  return ctx.user.id;
};
const missing = () => failed("Upload not found", { code: "NOT_FOUND" });
const invalid = (message: string) => failed(message, { code: "VALIDATION_FAILED" });
const active = (status: string) => status === "initiated" || status === "uploading";
const storage = (ctx: TimestateRpcContext) =>
  createObjectStorageService({ client: ctx.s3, bucket: ctx.objectStorage.bucket });
async function notice(
  db: PrivateFilesExecutor,
  ownerId: string,
  id: string,
  kind: "initiated" | "staged" | "completed" | "canceled" | "failed",
  suffix: string = "",
) {
  await recordNotification(db, {
    ownerId,
    eventKey: `upload.${kind}:${id}:${suffix}`,
    kind: `upload.${kind}`,
    message: `Upload ${kind}`,
    targetId: id,
  });
}
export const uploadService = {
  async initiate(ctx: TimestateRpcContext, body: InitiateBody) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const current = await repo.byKey(tx, ownerId, body.idempotencyKey);
      if (current) {
        if (
          current.fileName !== body.fileName ||
          current.mimeType !== body.mimeType ||
          current.totalBytes !== body.totalBytes ||
          current.folderId !== (body.folderId ?? null) ||
          current.sha256Hex !== (body.sha256Hex ?? null)
        )
          return invalid("Idempotency key is already used for another upload");
        return success(toUpload(current));
      }
      if (!supportedDeclaredFile(body.fileName, body.mimeType))
        return invalid("Unsupported declared file type");
      if (body.folderId && !(await files.findFolder(tx, ownerId, body.folderId))) return missing();
      const row = await repo.insert(tx, {
        id: randomUUID(),
        ownerId,
        folderId: body.folderId ?? null,
        idempotencyKey: body.idempotencyKey,
        fileName: body.fileName,
        mimeType: body.mimeType,
        totalBytes: body.totalBytes,
        sha256Hex: body.sha256Hex ?? null,
        status: "initiated",
      });
      await notice(tx, ownerId, row.id, "initiated");
      return success(toUpload(row));
    });
  },
  async stage(ctx: TimestateRpcContext, id: string, body: ChunkBody) {
    const ownerId = owner(ctx);
    const bytes = Buffer.from(body.contentBase64, "base64");
    if (
      !bytes.length ||
      bytes.length > chunkMaxBytes ||
      bytes.toString("base64") !== body.contentBase64 ||
      sha256Hex(bytes) !== body.sha256Hex
    )
      return invalid("Chunk size, base64 or SHA-256 mismatch");
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const row = await repo.find(tx, ownerId, id);
      if (!row) return missing();
      if (!active(row.status)) return invalid("Upload is no longer active");
      const existing = await repo.getChunk(tx, id, body.offset);
      if (existing)
        return existing.sha256Hex === body.sha256Hex && existing.sizeBytes === bytes.length
          ? success(toUpload(row))
          : invalid("Conflicting chunk replay");
      if (body.offset !== row.receivedBytes || row.receivedBytes + bytes.length > row.totalBytes)
        return invalid("Unexpected chunk offset or length");
      if (bytes.length !== chunkMaxBytes && row.receivedBytes + bytes.length !== row.totalBytes)
        return invalid("Use full-sized chunks except the final chunk");
      const objectKey = `users/${ownerId}/uploads/${id}/${body.offset}`;
      try {
        await storage(ctx).putObject({
          key: objectKey,
          body: bytes,
          contentType: "application/octet-stream",
        });
      } catch {
        await notice(tx, ownerId, id, "failed", `chunk-${body.offset}`);
        return failed("Storage unavailable; retry chunk", { code: "STORAGE_PING_FAILED" });
      }
      await repo.insertChunk(tx, {
        uploadId: id,
        index: body.offset,
        sha256Hex: body.sha256Hex,
        sizeBytes: bytes.length,
        objectKey,
      });
      const updated = await repo.update(tx, ownerId, id, {
        receivedBytes: row.receivedBytes + bytes.length,
        status: "uploading",
      });
      await notice(tx, ownerId, id, "staged", String(body.offset));
      return success(toUpload(updated));
    });
  },
  async complete(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const row = await repo.find(tx, ownerId, id);
      if (!row) return missing();
      if (row.status === "completed") return success(toUpload(row));
      if (!active(row.status)) return invalid("Upload is no longer active");
      if (row.receivedBytes !== row.totalBytes) return invalid("Upload is incomplete");
      if (row.folderId && !(await files.findFolder(tx, ownerId, row.folderId))) return missing();
      const chunks = await repo.chunks(tx, id);
      const data = Buffer.alloc(row.totalBytes);
      let offset = 0;
      try {
        for (const chunk of chunks) {
          const bytes = await storage(ctx).getObjectBody(chunk.objectKey);
          if (
            chunk.index !== offset ||
            bytes.length !== chunk.sizeBytes ||
            sha256Hex(bytes) !== chunk.sha256Hex
          )
            throw new Error("Stored chunk checksum mismatch");
          data.set(bytes, offset);
          offset += bytes.length;
        }
      } catch {
        await notice(tx, ownerId, id, "failed", "reassembly");
        return failed("Stored chunks could not be read safely; retry", {
          code: "STORAGE_PING_FAILED",
        });
      }
      if (offset !== row.totalBytes || (row.sha256Hex && sha256Hex(data) !== row.sha256Hex)) {
        await repo.update(tx, ownerId, id, { status: "failed", errorCode: "CHECKSUM_MISMATCH" });
        await notice(tx, ownerId, id, "failed", "checksum");
        return invalid("Final file checksum mismatch");
      }
      const store: PrivateFileStore = {
        async save(record) {
          await files.insertFile(tx, { ...record, folderId: row.folderId });
        },
        findById: (fileId) => files.findFile(tx, ownerId, fileId),
      };
      const service = createPrivateFileService({
        objectStorage: storage(ctx),
        store,
        policy: { ...defaultPrivateFileUploadPolicy, maxSizeBytes: maxInlineBytes },
        validate: validateStatementFormat,
      });
      const result = await service.upload({
        ownerId,
        fileName: row.fileName,
        declaredMimeType: row.mimeType,
        body: data,
      });
      if (!result.ok) {
        if (result.problem.code === "FILE_VALIDATION_FAILED")
          await repo.update(tx, ownerId, id, { status: "failed", errorCode: result.problem.code });
        await notice(tx, ownerId, id, "failed", result.problem.code);
        return failed(result.problem.message, { code: result.problem.code });
      }
      const completed = await repo.update(tx, ownerId, id, {
        status: "completed",
        fileId: result.value.id,
        errorCode: null,
      });
      await notice(tx, ownerId, id, "completed");
      return success(toUpload(completed));
    });
  },
  async cancel(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const row = await repo.find(tx, ownerId, id);
      if (!row) return missing();
      if (row.status === "canceled") return success(toUpload(row));
      if (!active(row.status)) return invalid("Upload is no longer active");
      const canceled = await repo.update(tx, ownerId, id, { status: "canceled" });
      await notice(tx, ownerId, id, "canceled");
      return success(toUpload(canceled));
    });
  },
  async get(ctx: TimestateRpcContext, id: string) {
    const row = await repo.find(ctx.database.db, owner(ctx), id);
    return row ? success(toUpload(row)) : missing();
  },
  async list(ctx: TimestateRpcContext, filter: UploadFilter) {
    return success(await repo.list(ctx.database.db, owner(ctx), filter));
  },
};
