import type {
  CreatePrivateFileServiceOptions,
  PrivateFileRecord,
} from "../types/private-files.types.js";

import { randomUUID } from "node:crypto";

import { sha256Hex } from "@timestate/packages-crypto";
import { fail, ok, type Result } from "@timestate/packages-errors";
import { sanitizeFileName, validateUploadedFile } from "@timestate/packages-files";

/** New stored keys identify the owner's immutable file, never its document name. */
export function buildPrivateObjectKey(ownerId: string, fileId: string, _fileName?: string): string {
  return `users/${ownerId}/files/${fileId}/object`;
}

export function createPrivateFileService(options: CreatePrivateFileServiceOptions) {
  const { objectStorage, store, policy } = options;

  return {
    async upload(input: {
      ownerId: string;
      fileName: string;
      declaredMimeType: string;
      body: Uint8Array;
    }): Promise<Result<PrivateFileRecord>> {
      const validation = options.validate
        ? await options.validate(input)
        : await validateUploadedFile({
            fileName: input.fileName,
            sizeBytes: input.body.byteLength,
            declaredMimeType: input.declaredMimeType,
            data: input.body,
            policy,
          });
      if (!validation.valid) {
        return fail({
          code: "FILE_VALIDATION_FAILED",
          message: validation.issues.map((issue) => issue.message).join("; "),
        });
      }

      const fileId = randomUUID();
      const safeName = sanitizeFileName(input.fileName);
      const objectKey = buildPrivateObjectKey(input.ownerId, fileId);

      try {
        await objectStorage.putObject({
          key: objectKey,
          body: input.body,
          contentType: input.declaredMimeType,
        });
      } catch {
        // Provider exceptions may include private object names, URLs and credential detail.
        return fail({ code: "FILE_STORAGE_FAILED", message: "Failed to store file" });
      }

      const record: PrivateFileRecord = {
        id: fileId,
        ownerId: input.ownerId,
        objectKey,
        fileName: safeName,
        mimeType: input.declaredMimeType,
        sizeBytes: input.body.byteLength,
        sha256Hex: sha256Hex(input.body),
        createdAt: new Date(),
      };
      await store.save(record);
      return ok(record);
    },

    async read(input: {
      requesterId: string;
      fileId: string;
    }): Promise<Result<{ record: PrivateFileRecord; body: Uint8Array }>> {
      const record = await store.findById(input.fileId);
      if (record === undefined) {
        return fail({ code: "FILE_NOT_FOUND", message: "File not found" });
      }
      if (record.ownerId !== input.requesterId) {
        return fail({
          code: "FILE_ACCESS_DENIED",
          message: "You do not have access to this file",
        });
      }

      try {
        const body = await objectStorage.getObjectBody(record.objectKey, record.sizeBytes);
        if (body.byteLength !== record.sizeBytes || sha256Hex(body) !== record.sha256Hex) {
          return fail({
            code: "FILE_STORAGE_FAILED",
            message: "Stored file could not be verified",
          });
        }
        return ok({ record, body });
      } catch {
        return fail({ code: "FILE_STORAGE_FAILED", message: "Failed to read file" });
      }
    },
  };
}
