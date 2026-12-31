import type { ObjectStorageService } from "@timestate/feature-object-storage";
import type { FileRow, PrivateFilesExecutor } from "../repositories/private-files.repository.js";

import { afterEach, describe, expect, it, vi } from "vitest";

import { sha256Hex } from "@timestate/packages-crypto";

import { privateFilesRepository } from "../repositories/private-files.repository.js";
import { findVerifiedContentMatch } from "./private-files.dedup.js";

const bytes = Buffer.from("Synthetic statement for QA\n");
const intent = {
  fileName: "new-name.txt",
  mimeType: "text/plain",
  totalBytes: bytes.length,
  sha256Hex: sha256Hex(bytes),
};
const file = {
  id: "existing",
  ownerId: "owner-a",
  fileName: "old-name.txt",
  originalFileName: "old-name.txt",
  renameState: "pending",
  mimeType: "text/plain",
  objectKey: "users/owner-a/original",
  sizeBytes: bytes.length,
  sha256Hex: intent.sha256Hex,
  folderId: null,
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} satisfies FileRow;
const db = {} as PrivateFilesExecutor;
const read = vi.fn();
const storage = { getObjectBody: read } as unknown as ObjectStorageService;
afterEach(() => {
  vi.restoreAllMocks();
  read.mockReset();
});

describe("verified owner-scoped content reuse", () => {
  it("reuses identical bytes under a new filename, without changing the original", async () => {
    const query = vi.spyOn(privateFilesRepository, "findContentMatches").mockResolvedValue([file]);
    read.mockResolvedValue(bytes);
    expect(await findVerifiedContentMatch(db, storage, "owner-a", intent)).toEqual(file);
    expect(query).toHaveBeenCalledWith(db, "owner-a", intent.sha256Hex, intent.totalBytes);
    expect(read).toHaveBeenCalledWith(file.objectKey, bytes.length);
  });
  it("does not trust a matching name or another owner's row", async () => {
    vi.spyOn(privateFilesRepository, "findContentMatches").mockResolvedValue([
      { ...file, ownerId: "owner-b" },
      { ...file, sha256Hex: "different" },
      { ...file, deletedAt: new Date() },
    ]);
    expect(await findVerifiedContentMatch(db, storage, "owner-a", intent)).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });
  it("refuses corrupt, unavailable, or mismatched format data", async () => {
    vi.spyOn(privateFilesRepository, "findContentMatches").mockResolvedValue([file]);
    read.mockResolvedValue(Buffer.alloc(bytes.length));
    expect(await findVerifiedContentMatch(db, storage, "owner-a", intent)).toBeUndefined();
    read.mockRejectedValue(new Error("unavailable"));
    expect(await findVerifiedContentMatch(db, storage, "owner-a", intent)).toBeUndefined();
    read.mockResolvedValue(bytes);
    expect(
      await findVerifiedContentMatch(db, storage, "owner-a", {
        ...intent,
        fileName: "wrong.pdf",
        mimeType: "application/pdf",
      }),
    ).toBeUndefined();
  });
  it("does not look up a missing checksum", async () => {
    const query = vi.spyOn(privateFilesRepository, "findContentMatches");
    expect(
      await findVerifiedContentMatch(db, storage, "owner-a", {
        ...intent,
        sha256Hex: null,
      }),
    ).toBeUndefined();
    expect(query).not.toHaveBeenCalled();
  });
});
