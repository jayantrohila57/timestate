import type { FileRow, PrivateFilesExecutor } from "@timestate/module-private-files";
import type { fileUpload } from "@timestate/packages-db";
import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkStorageQuota,
  privateFilesRepository as files,
  findVerifiedContentMatch,
} from "@timestate/module-private-files";
import { sha256Hex } from "@timestate/packages-crypto";

import { uploadRepository as repo } from "../repositories/upload.repository.js";
import { uploadService } from "./upload.service.js";

vi.mock("@timestate/module-notifications", () => ({ recordNotification: vi.fn() }));
vi.mock("@timestate/module-private-files", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@timestate/module-private-files")>()),
  checkStorageQuota: vi.fn(),
  findVerifiedContentMatch: vi.fn(),
}));
type UploadRow = typeof fileUpload.$inferSelect;
const bytes = Buffer.from("Mock bank statement contents\n");
const owner = "qa-owner";
const hash = sha256Hex(bytes);
const tx = {} as PrivateFilesExecutor;
const uploads = new Map<string, UploadRow>();
const storedFiles: FileRow[] = [];
const objects = new Map<string, Uint8Array>();
const stageKeys = new Map<string, string>();
const folder = "00000000-0000-4000-8000-000000000002";
const id1 = "00000000-0000-4000-8000-000000000010";
const id2 = "00000000-0000-4000-8000-000000000011";
const base = {
  ownerId: owner,
  folderId: null,
  fileId: null,
  fileName: "original.txt",
  mimeType: "text/plain",
  totalBytes: bytes.length,
  receivedBytes: bytes.length,
  sha256Hex: hash,
  errorCode: null,
  status: "uploading",
  deduplicated: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const putObject = vi.fn(async ({ key, body }: { key: string; body: Uint8Array }) => {
  objects.set(key, body);
});
const ctx = {
  user: { id: owner },
  database: { db: tx },
  objectStorage: {
    putObject,
    getObjectBody: async (key: string) => {
      const data = objects.get(key);
      if (!data) throw new Error("missing");
      return data;
    },
    deleteObject: async (key: string) => {
      objects.delete(key);
    },
  },
  logger: { warn: vi.fn() },
} as unknown as TimestateRpcContext;

beforeEach(() => {
  vi.restoreAllMocks();
  putObject.mockClear();
  vi.mocked(checkStorageQuota).mockReset().mockResolvedValue(null);
  uploads.clear();
  objects.clear();
  storedFiles.length = 0;
  stageKeys.clear();
  // Model the real repository's owner transaction lock: no overlapping admission/finalization.
  let tail = Promise.resolve();
  vi.spyOn(files, "transaction").mockImplementation(async (_database, _ownerId, fn) => {
    const previous = tail;
    let release = () => {};
    tail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      return await fn(tx as Parameters<typeof fn>[0]);
    } finally {
      release();
    }
  });
  vi.spyOn(files, "insertFile").mockImplementation(async (_db, row) => {
    const file = { ...row, deletedAt: null, updatedAt: new Date() } as FileRow;
    storedFiles.push(file);
    return file;
  });
  vi.spyOn(files, "ensureUncategorizedFolder").mockResolvedValue(folder);
  vi.spyOn(repo, "find").mockImplementation(async (_db, _owner, id) => uploads.get(id));
  vi.spyOn(repo, "chunks").mockImplementation(
    (_db, id) =>
      Promise.resolve([
        {
          uploadId: id,
          index: 0,
          sizeBytes: bytes.length,
          sha256Hex: hash,
          objectKey: stageKeys.get(id) ?? "",
          createdAt: new Date(),
        },
      ]) as unknown as ReturnType<typeof repo.chunks>,
  );
  vi.spyOn(repo, "update").mockImplementation(async (_db, _owner, id, fields) => {
    const row = uploads.get(id);
    if (!row) throw new Error("No upload");
    const next = { ...row, ...fields };
    uploads.set(id, next);
    return next;
  });
  vi.spyOn(repo, "byKey").mockResolvedValue(undefined);
  vi.spyOn(repo, "insert").mockImplementation(async (_db, row) => {
    const next = { ...base, ...row } as UploadRow;
    uploads.set(row.id, next);
    return next;
  });
  vi.mocked(findVerifiedContentMatch).mockImplementation(async (_db, _storage, ownerId, intent) =>
    storedFiles.find(
      (file) =>
        file.ownerId === ownerId &&
        file.sha256Hex === intent.sha256Hex &&
        file.sizeBytes === intent.totalBytes,
    ),
  );
});
function staged(id: string) {
  const key = `stage/${id}`;
  stageKeys.set(id, key);
  objects.set(key, bytes);
  uploads.set(id, { ...base, id, idempotencyKey: id });
}
describe("atomic upload deduplication", () => {
  it("two simultaneous completions retain one final object and one file record", async () => {
    staged(id1);
    staged(id2);
    const results = await Promise.all([
      uploadService.complete(ctx, id1),
      uploadService.complete(ctx, id2),
    ]);
    expect(results.every((result) => result.status === "success")).toBe(true);
    expect(storedFiles).toHaveLength(1);
    expect(uploads.get(id1)?.fileId).toBe(uploads.get(id2)?.fileId);
    expect(
      [uploads.get(id1)?.deduplicated, uploads.get(id2)?.deduplicated].filter(Boolean),
    ).toHaveLength(1);
    expect([...objects.keys()]).toEqual([storedFiles[0]?.objectKey]);
  });
  it("preflight completion for existing bytes skips both staging and quota reservation", async () => {
    staged(id1);
    await uploadService.complete(ctx, id1);
    putObject.mockClear();
    const result = await uploadService.initiate(ctx, {
      idempotencyKey: "new-intent",
      fileName: "renamed.txt",
      mimeType: "text/plain",
      totalBytes: bytes.length,
      sha256Hex: hash,
    });
    expect(result).toMatchObject({
      status: "success",
      data: {
        deduplicated: true,
        status: "completed",
        fileId: storedFiles[0]?.id,
      },
    });
    expect(checkStorageQuota).not.toHaveBeenCalled();
    expect(putObject).not.toHaveBeenCalled();
    expect(storedFiles).toHaveLength(1);
  });
});
