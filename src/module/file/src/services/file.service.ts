import type { PrivateFileStore } from "@timestate/module-private-files";
import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { StorageQuota } from "../schema/file.schema.js";

import { createHash } from "node:crypto";

import {
  checkStorageQuota,
  createPrivateFileService,
  defaultPrivateFileUploadPolicy,
  fileKind,
  findVerifiedContentMatch,
  type PrivateFilesExecutor,
  readStorageQuota,
  privateFilesRepository as repo,
  toFileRecord,
  validateStatementFormat,
} from "@timestate/module-private-files";
import {
  type FileListFilter,
  fileListSchema,
  maxInlineBytes,
  type UpdateFile,
  type UploadBody,
} from "@timestate/module-private-files/schemas";
import { failed, success } from "@timestate/packages-errors";

import { fileRepository } from "../repositories/file.repository.js";

const notFound = () => failed("Record not found", { code: "NOT_FOUND" });
const invalid = (message: string) => failed(message, { code: "VALIDATION_FAILED" });
const owner = (ctx: TimestateRpcContext) => {
  if (!ctx.user) throw new Error("Authenticated user required");
  return ctx.user.id;
};
const objectService = (ctx: TimestateRpcContext) => ctx.objectStorage;
const cloudInlineLimit = 3 * 1024 * 1024;
function isCloudStorage(ctx: TimestateRpcContext) {
  return (
    (ctx.env as { OBJECT_STORAGE_PROVIDER?: string } | undefined)?.OBJECT_STORAGE_PROVIDER ===
    "blob"
  );
}

async function folderValid(db: PrivateFilesExecutor, ownerId: string, folderId?: string | null) {
  return folderId == null || (await repo.findFolder(db, ownerId, folderId)) !== undefined;
}
function fileStore(
  db: PrivateFilesExecutor,
  ownerId: string,
  folderId: string | null,
): PrivateFileStore {
  return {
    async save(record) {
      await repo.insertFile(db, { ...record, ownerId, folderId });
    },
    findById(id) {
      return repo.findFile(db, ownerId, id);
    },
  };
}
function fileService(ctx: TimestateRpcContext, db: PrivateFilesExecutor, folderId: string | null) {
  return createPrivateFileService({
    objectStorage: objectService(ctx),
    store: fileStore(db, owner(ctx), folderId),
    policy: { ...defaultPrivateFileUploadPolicy, maxSizeBytes: maxInlineBytes },
    validate: validateStatementFormat,
  });
}

export const privateFilesService = {
  async uploadFile(ctx: TimestateRpcContext, body: UploadBody) {
    const ownerId = owner(ctx);
    const bytes = Buffer.from(body.contentBase64, "base64");
    if (isCloudStorage(ctx) && bytes.length > cloudInlineLimit)
      return invalid("Use the chunked upload workflow for files larger than 3 MiB");
    if (
      bytes.length === 0 ||
      bytes.length > maxInlineBytes ||
      bytes.toString("base64") !== body.contentBase64
    )
      return invalid("Invalid or oversized file data");
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      if (!(await folderValid(tx, ownerId, body.folderId))) return notFound();
      const duplicate = await findVerifiedContentMatch(tx, objectService(ctx), ownerId, {
        fileName: body.fileName,
        mimeType: body.mimeType,
        totalBytes: bytes.length,
        sha256Hex: createHash("sha256").update(bytes).digest("hex"),
      });
      if (duplicate) return success(toFileRecord(duplicate), "Identical existing file reused");
      const quota = await checkStorageQuota(tx, ownerId, objectService(ctx), bytes.length);
      if (quota) return quota;
      const result = await fileService(
        ctx,
        tx,
        body.folderId ?? (await repo.ensureUncategorizedFolder(tx, ownerId)),
      ).upload({
        ownerId,
        fileName: body.fileName,
        declaredMimeType: body.mimeType,
        body: bytes,
      });
      if (!result.ok) return failed(result.problem.message, { code: result.problem.code });
      const row = await repo.findFile(tx, ownerId, result.value.id);
      if (!row) throw new Error("Uploaded file record missing");
      return success(toFileRecord(row));
    });
  },
  async storageQuota(ctx: TimestateRpcContext): Promise<TimestateResponse<StorageQuota>> {
    try {
      return success(
        await repo.transaction(ctx.database, owner(ctx), (tx) =>
          readStorageQuota(tx, owner(ctx), objectService(ctx)),
        ),
      );
    } catch {
      return failed("Storage quota is unavailable; retry later", { code: "STORAGE_PING_FAILED" });
    }
  },
  async listFiles(ctx: TimestateRpcContext, filter: FileListFilter) {
    if (!(await folderValid(ctx.database.db, owner(ctx), filter.folderId))) return notFound();
    return success(
      fileListSchema.parse(await fileRepository.listFiles(ctx.database.db, owner(ctx), filter)),
    );
  },
  async getFile(ctx: TimestateRpcContext, id: string) {
    const row = await repo.findFile(ctx.database.db, owner(ctx), id);
    return row ? success(toFileRecord(row)) : notFound();
  },
  async updateFile(ctx: TimestateRpcContext, id: string, body: UpdateFile) {
    const ownerId = owner(ctx);
    return repo.transaction(ctx.database, ownerId, async (tx) => {
      const current = await repo.findFile(tx, ownerId, id);
      if (!(current && (await folderValid(tx, ownerId, body.folderId)))) return notFound();
      if (body.fileName !== undefined && fileKind(body.fileName) !== fileKind(current.fileName))
        return invalid("Renaming cannot change the file kind");
      if (
        body.restoreOriginalName &&
        current.renameState === "restored" &&
        current.originalFileName === current.fileName &&
        body.folderId === undefined
      )
        return success(toFileRecord(current), "Original filename restored");
      const restore =
        body.restoreOriginalName && current.renameState === "auto" && current.originalFileName;
      if (body.restoreOriginalName && !restore)
        return invalid("Original name is not available to restore");
      const row = await fileRepository.updateFile(tx, ownerId, id, {
        ...(restore ? { fileName: restore, renameState: "restored" as const } : {}),
        ...(body.fileName === undefined
          ? {}
          : { fileName: body.fileName, renameState: "manual" as const }),
        ...(body.folderId === undefined ? {} : { folderId: body.folderId }),
      });
      return row
        ? success(
            toFileRecord(row),
            body.restoreOriginalName ? "Original filename restored" : undefined,
          )
        : notFound();
    });
  },
  async deleteFile(ctx: TimestateRpcContext, id: string) {
    const row = await repo.transaction(ctx.database, owner(ctx), (tx) =>
      fileRepository.updateFile(tx, owner(ctx), id, { deletedAt: new Date() }),
    );
    return row ? success({ id, deleted: true as const }) : notFound();
  },
  async readFileBytes(ctx: TimestateRpcContext, id: string) {
    const ownerId = owner(ctx);
    const row = await repo.findFile(ctx.database.db, ownerId, id);
    if (!row) return notFound();
    const result = await fileService(ctx, ctx.database.db, null).read({
      requesterId: ownerId,
      fileId: id,
    });
    if (!result.ok)
      return failed(result.problem.message, {
        code: result.problem.code === "FILE_NOT_FOUND" ? "NOT_FOUND" : result.problem.code,
      });
    return success({
      file: toFileRecord(row),
      bytes: result.value.body,
    });
  },
  async downloadFile(ctx: TimestateRpcContext, id: string) {
    const result = await this.readFileBytes(ctx, id);
    if (result.status !== "success" || !result.data)
      return failed(result.message, { code: result.error?.code ?? "FILE_STORAGE_FAILED" });
    if (isCloudStorage(ctx) && result.data.bytes.length > cloudInlineLimit)
      return invalid("Use the authenticated binary download endpoint for files larger than 3 MiB");
    return success({
      file: result.data.file,
      contentBase64: Buffer.from(result.data.bytes).toString("base64"),
    });
  },
};
