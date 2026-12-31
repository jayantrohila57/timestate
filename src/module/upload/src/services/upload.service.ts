import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { randomUUID } from "node:crypto";

import { recordNotification } from "@timestate/module-notifications";
import {
  checkStorageQuota,
  createPrivateFileService,
  defaultPrivateFileUploadPolicy,
  type FileRow,
  privateFilesRepository as files,
  findVerifiedContentMatch,
  type PrivateFilesExecutor,
  supportedDeclaredFile,
  validateStatementFormat,
} from "@timestate/module-private-files";
import { maxInlineBytes } from "@timestate/module-private-files/schemas";
import { sha256Hex } from "@timestate/packages-crypto";
import { failed, success, type TimestateResponse } from "@timestate/packages-errors";
import { emitCommittedMetric } from "@timestate/packages-logger/metrics";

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
function uploadTerminalMetric(
  committed: boolean,
  outcome: "completed" | "reused" | "failed" | "canceled",
  row: { createdAt: Date; totalBytes: number },
) {
  emitCommittedMetric(committed, "timestate.upload.terminal", 1, { outcome });
  emitCommittedMetric(
    committed,
    "timestate.upload.elapsed_ms",
    Math.max(0, Date.now() - row.createdAt.getTime()),
    { outcome },
  );
  if (outcome === "completed" || outcome === "reused")
    emitCommittedMetric(committed, "timestate.upload.bytes", row.totalBytes, { outcome });
}
const storage = (ctx: TimestateRpcContext) => ctx.objectStorage;
async function notice(
  db: PrivateFilesExecutor,
  ownerId: string,
  id: string,
  kind: "initiated" | "staged" | "completed" | "canceled" | "failed",
  suffix: string = "",
) {
  const terminal = kind !== "initiated" && kind !== "staged";
  const upload = terminal ? await repo.find(db, ownerId, id) : undefined;
  await recordNotification(db, {
    inboxVisible: terminal && !upload?.idempotencyKey.startsWith("import:"),
    preference: kind === "failed" ? "actionRequired" : "uploadResults",
    ownerId,
    eventKey: `upload.${kind}:${id}:${suffix}`,
    kind: `upload.${kind}`,
    message: `Upload ${kind}`,
    targetId: id,
  });
}
/** Cleanup is best-effort after a committed terminal transition. Never delete a final file. */
async function discardObject(ctx: TimestateRpcContext, key: string) {
  try {
    await storage(ctx).deleteObject(key);
  } catch {
    ctx.logger.warn("Upload staging object cleanup failed; retry terminal operation");
  }
}
export async function discardTerminalUploadChunks(
  ctx: TimestateRpcContext,
  ownerId: string,
  id: string,
) {
  try {
    const row = await repo.find(ctx.database.db, ownerId, id);
    if (!row || (row.status !== "completed" && row.status !== "canceled")) return;
    const chunks = await repo.chunks(ctx.database.db, id);
    for (const chunk of chunks) await discardObject(ctx, chunk.objectKey);
  } catch {
    ctx.logger.warn("Upload staging cleanup unavailable; retry terminal operation");
  }
}

/** Caller must hold the same owner transaction used by upload finalization and workflow cancellation. */
export async function cancelActiveUploadInTransaction(
  tx: PrivateFilesExecutor,
  ownerId: string,
  id: string,
) {
  const row = await repo.find(tx, ownerId, id);
  if (!(row && active(row.status))) return row;
  const canceled = await repo.update(tx, ownerId, id, { status: "canceled" });
  await notice(tx, ownerId, id, "canceled");
  return canceled;
}

export function matchesUploadIntent(
  row: NonNullable<Awaited<ReturnType<typeof repo.find>>>,
  body: Omit<InitiateBody, "idempotencyKey">,
) {
  return (
    row.fileName === body.fileName &&
    row.mimeType === body.mimeType &&
    row.totalBytes === body.totalBytes &&
    row.folderId === (body.folderId ?? null) &&
    row.sha256Hex === (body.sha256Hex ?? null)
  );
}
export async function validateUploadIntent(
  tx: PrivateFilesExecutor,
  ownerId: string,
  body: Omit<InitiateBody, "idempotencyKey">,
) {
  if (!supportedDeclaredFile(body.fileName, body.mimeType))
    return invalid("Unsupported declared file type");
  if (body.folderId && !(await files.findFolder(tx, ownerId, body.folderId))) return missing();
  return null;
}
/** Call after validation, inside owner transaction; shared by standalone and atomic batch initiation. */
export async function reserveUploadInTransaction(
  tx: PrivateFilesExecutor,
  ownerId: string,
  body: InitiateBody,
  duplicate?: FileRow,
) {
  const row = await repo.insert(tx, {
    id: randomUUID(),
    ownerId,
    folderId: body.folderId ?? null,
    idempotencyKey: body.idempotencyKey,
    fileName: body.fileName,
    mimeType: body.mimeType,
    totalBytes: body.totalBytes,
    sha256Hex: body.sha256Hex ?? null,
    status: duplicate ? "completed" : "initiated",
    deduplicated: Boolean(duplicate),
    fileId: duplicate?.id,
    receivedBytes: duplicate ? body.totalBytes : 0,
  });
  await notice(tx, ownerId, row.id, duplicate ? "completed" : "initiated");
  return row;
}
export const uploadService = {
  async initiate(ctx: TimestateRpcContext, body: InitiateBody) {
    const ownerId = owner(ctx);
    return files.transaction(ctx.database, ownerId, async (tx) => {
      const current = await repo.byKey(tx, ownerId, body.idempotencyKey);
      if (current)
        return matchesUploadIntent(current, body)
          ? success(toUpload(current))
          : invalid("Idempotency key is already used for another upload");
      const problem = await validateUploadIntent(tx, ownerId, body);
      if (problem) return problem;
      const duplicate = await findVerifiedContentMatch(tx, storage(ctx), ownerId, body);
      if (!duplicate) {
        const quota = await checkStorageQuota(tx, ownerId, storage(ctx), body.totalBytes);
        if (quota) return quota;
      }
      return success(toUpload(await reserveUploadInTransaction(tx, ownerId, body, duplicate)));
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
    const inspect = async (tx: PrivateFilesExecutor) => {
      const row = await repo.find(tx, ownerId, id);
      if (!row) return { response: missing() } as const;
      if (!active(row.status)) return { response: invalid("Upload is no longer active") } as const;
      const existing = await repo.getChunk(tx, id, body.offset);
      if (existing)
        return {
          response:
            existing.sha256Hex === body.sha256Hex && existing.sizeBytes === bytes.length
              ? success(toUpload(row))
              : invalid("Conflicting chunk replay"),
        } as const;
      if (body.offset !== row.receivedBytes || row.receivedBytes + bytes.length > row.totalBytes)
        return { response: invalid("Unexpected chunk offset or length") } as const;
      if (bytes.length !== chunkMaxBytes && row.receivedBytes + bytes.length !== row.totalBytes)
        return { response: invalid("Use full-sized chunks except the final chunk") } as const;
      return { row } as const;
    };
    const initial = await files.transaction(ctx.database, ownerId, inspect);
    if ("response" in initial) return initial.response;
    // Each competing request has a unique staging key; failed/conflicting replays cannot overwrite a committed chunk.
    const objectKey = `users/${ownerId}/uploads/${id}/${body.offset}-${randomUUID()}`;
    try {
      await storage(ctx).putObject({
        key: objectKey,
        body: bytes,
        contentType: "application/octet-stream",
      });
    } catch {
      await discardObject(ctx, objectKey);
      await notice(ctx.database.db, ownerId, id, "failed", `chunk-${body.offset}`);
      return failed("Storage unavailable; retry chunk", { code: "STORAGE_PING_FAILED" });
    }
    // Network I/O above never holds the per-owner advisory transaction lock.
    let result: { response: TimestateResponse<ReturnType<typeof toUpload>>; retained: boolean };
    try {
      result = await files.transaction(ctx.database, ownerId, async (tx) => {
        const current = await inspect(tx);
        if ("response" in current) return { response: current.response, retained: false };
        await repo.insertChunk(tx, {
          uploadId: id,
          index: body.offset,
          sha256Hex: body.sha256Hex,
          sizeBytes: bytes.length,
          objectKey,
        });
        const updated = await repo.update(tx, ownerId, id, {
          receivedBytes: current.row.receivedBytes + bytes.length,
          status: "uploading",
        });
        await notice(tx, ownerId, id, "staged", String(body.offset));
        return { response: success(toUpload(updated)), retained: true };
      });
    } catch (err) {
      // Commit outcome can be ambiguous after a connection failure. Do not remove a potentially committed object.
      ctx.logger.warn(
        { err, uploadId: id },
        "chunk commit uncertain; staging object retained for reconciliation",
      );
      throw err;
    }
    if (!result.retained) await discardObject(ctx, objectKey);
    return result.response;
  },
  async complete(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    const snapshot = await files.transaction(ctx.database, ownerId, async (tx) => {
      const row = await repo.find(tx, ownerId, id);
      if (!row) return { response: missing() } as const;
      if (row.status === "completed")
        return { response: success(toUpload(row)), completed: true } as const;
      if (!active(row.status)) return { response: invalid("Upload is no longer active") } as const;
      if (row.receivedBytes !== row.totalBytes)
        return { response: invalid("Upload is incomplete") } as const;
      if (row.folderId && !(await files.findFolder(tx, ownerId, row.folderId)))
        return { response: missing() } as const;
      return { row, chunks: await repo.chunks(tx, id) } as const;
    });
    if ("response" in snapshot) {
      if ("completed" in snapshot && snapshot.completed)
        await discardTerminalUploadChunks(ctx, ownerId, id);
      return snapshot.response;
    }
    const { row, chunks } = snapshot;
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
      const latest = await repo.find(ctx.database.db, ownerId, id);
      if (latest?.status === "completed") return success(toUpload(latest));
      if (!(latest && active(latest.status))) return invalid("Upload is no longer active");
      await notice(ctx.database.db, ownerId, id, "failed", "reassembly");
      return failed("Stored chunks could not be read safely; retry", {
        code: "STORAGE_PING_FAILED",
      });
    }
    const markFailed = async (code: string, suffix: string) => {
      const result = await files.transaction(ctx.database, ownerId, async (tx) => {
        const latest = await repo.find(tx, ownerId, id);
        if (!(latest && active(latest.status))) return { row: latest, changed: false };
        const failedRow = await repo.update(tx, ownerId, id, { status: "failed", errorCode: code });
        await notice(tx, ownerId, id, "failed", suffix);
        return { row: failedRow, changed: true };
      });
      if (result.row) uploadTerminalMetric(result.changed, "failed", result.row);
      return result.row;
    };
    if (offset !== row.totalBytes || (row.sha256Hex && sha256Hex(data) !== row.sha256Hex)) {
      const latest = await markFailed("CHECKSUM_MISMATCH", "checksum");
      if (latest?.status === "completed") return success(toUpload(latest));
      return invalid("Final file checksum mismatch");
    }
    const contentIntent = { ...row, sha256Hex: sha256Hex(data) };
    const finishDuplicate = async (tx: PrivateFilesExecutor, candidate: FileRow) => {
      const completed = await repo.update(tx, ownerId, id, {
        status: "completed",
        fileId: candidate.id,
        deduplicated: true,
        errorCode: null,
      });
      await notice(tx, ownerId, id, "completed");
      return success(toUpload(completed));
    };
    const reused = await files.transaction(ctx.database, ownerId, async (tx) => {
      const latest = await repo.find(tx, ownerId, id);
      if (!latest) return { response: missing(), changed: false };
      if (latest.status === "completed")
        return { response: success(toUpload(latest)), changed: false };
      if (!active(latest.status) || latest.receivedBytes !== latest.totalBytes)
        return { response: invalid("Upload is no longer active"), changed: false };
      if (latest.folderId && !(await files.findFolder(tx, ownerId, latest.folderId)))
        return { response: missing(), changed: false };
      const duplicate = await findVerifiedContentMatch(tx, storage(ctx), ownerId, contentIntent);
      return duplicate
        ? { response: await finishDuplicate(tx, duplicate), changed: true }
        : undefined;
    });
    if (reused) {
      await discardTerminalUploadChunks(ctx, ownerId, id);
      uploadTerminalMetric(reused.changed, "reused", row);
      return reused.response;
    }
    // Reuse exact validation and final-object creation policy; collect the record only. DB insert and upload state are atomic below.
    const service = createPrivateFileService({
      objectStorage: storage(ctx),
      store: { save: () => {}, findById: async () => undefined },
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
      if (result.problem.code === "FILE_VALIDATION_FAILED") {
        const latest = await markFailed(result.problem.code, result.problem.code);
        if (latest?.status === "completed") return success(toUpload(latest));
      } else await notice(ctx.database.db, ownerId, id, "failed", result.problem.code);
      return failed(result.problem.message, { code: result.problem.code });
    }
    let finalized: {
      response: TimestateResponse<ReturnType<typeof toUpload>>;
      retained: boolean;
      changed: boolean;
    };
    try {
      finalized = await files.transaction(ctx.database, ownerId, async (tx) => {
        const latest = await repo.find(tx, ownerId, id);
        if (!latest) return { response: missing(), retained: false, changed: false };
        if (latest.status === "completed")
          return { response: success(toUpload(latest)), retained: false, changed: false };
        if (!active(latest.status) || latest.receivedBytes !== latest.totalBytes)
          return {
            response: invalid("Upload is no longer active"),
            retained: false,
            changed: false,
          };
        if (latest.folderId && !(await files.findFolder(tx, ownerId, latest.folderId)))
          return { response: missing(), retained: false, changed: false };
        const duplicate = await findVerifiedContentMatch(tx, storage(ctx), ownerId, contentIntent);
        if (duplicate)
          return { response: await finishDuplicate(tx, duplicate), retained: false, changed: true };
        await files.insertFile(tx, {
          ...result.value,
          folderId: latest.folderId ?? (await files.ensureUncategorizedFolder(tx, ownerId)),
        });
        const completed = await repo.update(tx, ownerId, id, {
          status: "completed",
          fileId: result.value.id,
          errorCode: null,
        });
        await notice(tx, ownerId, id, "completed");
        return { response: success(toUpload(completed)), retained: true, changed: true };
      });
    } catch (err) {
      ctx.logger.warn(
        { err, uploadId: id, fileId: result.value.id },
        "file commit uncertain; object retained for reconciliation",
      );
      throw err;
    }
    if (!finalized.retained) await discardObject(ctx, result.value.objectKey);
    await discardTerminalUploadChunks(ctx, ownerId, id);
    uploadTerminalMetric(finalized.changed, finalized.retained ? "completed" : "reused", row);
    return finalized.response;
  },
  async cancel(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    const result = await files.transaction(ctx.database, ownerId, async (tx) => {
      const previous = await repo.find(tx, ownerId, id);
      const row = await cancelActiveUploadInTransaction(tx, ownerId, id);
      if (!row) return { response: missing(), row, changed: false };
      return {
        response:
          row.status === "canceled"
            ? success(toUpload(row))
            : invalid("Upload is no longer active"),
        row,
        changed: Boolean(previous && active(previous.status) && row.status === "canceled"),
      };
    });
    await discardTerminalUploadChunks(ctx, ownerId, id);
    if (result.row) uploadTerminalMetric(result.changed, "canceled", result.row);
    return result.response;
  },
  async get(ctx: TimestateRpcContext, id: string) {
    const row = await repo.find(ctx.database.db, owner(ctx), id);
    return row ? success(toUpload(row)) : missing();
  },
  async list(ctx: TimestateRpcContext, filter: UploadFilter) {
    return success(await repo.list(ctx.database.db, owner(ctx), filter));
  },
};
