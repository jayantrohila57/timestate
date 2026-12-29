import type { ObjectStorageService } from "@timestate/feature-object-storage";
import type { FileRow, PrivateFilesExecutor } from "../repositories/private-files.repository.js";

import { sha256Hex } from "@timestate/packages-crypto";

import { privateFilesRepository } from "../repositories/private-files.repository.js";
import { validateStatementFormat } from "./private-files.formats.js";

/** Owner-scoped digest is only a lookup hint. Confirm stored bytes and the proposed file type. */
export async function findVerifiedContentMatch(
  db: PrivateFilesExecutor,
  storage: ObjectStorageService,
  ownerId: string,
  intent: {
    sha256Hex?: string | null | undefined;
    totalBytes: number;
    fileName: string;
    mimeType: string;
  },
): Promise<FileRow | undefined> {
  if (!intent.sha256Hex) return undefined;
  const candidates = await privateFilesRepository.findContentMatches(
    db,
    ownerId,
    intent.sha256Hex,
    intent.totalBytes,
  );
  for (const file of candidates) {
    // Never trust even the repository result to widen ownership or match scope.
    if (
      file.ownerId !== ownerId ||
      file.deletedAt ||
      file.sizeBytes !== intent.totalBytes ||
      file.sha256Hex !== intent.sha256Hex
    )
      continue;
    try {
      const bytes = await storage.getObjectBody(file.objectKey, intent.totalBytes);
      if (bytes.length !== intent.totalBytes || sha256Hex(bytes) !== intent.sha256Hex) continue;
      if (
        !(
          await validateStatementFormat({
            fileName: intent.fileName,
            declaredMimeType: intent.mimeType,
            body: bytes,
          })
        ).valid
      )
        continue;
      return file;
    } catch {
      // A missing or unreadable object must not be represented as a completed upload.
    }
  }
  return undefined;
}
