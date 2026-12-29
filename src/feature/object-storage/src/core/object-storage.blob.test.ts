import type {
  GetBlobResult,
  HeadBlobResult,
  ListBlobResultBlob,
  PutBlobResult,
} from "@vercel/blob";

import { BlobAccessError, BlobNotFoundError, del, get, head, list, put } from "@vercel/blob";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createVercelBlobObjectStorageService } from "./object-storage.blob.js";

vi.mock("@vercel/blob", async (original) => ({
  ...(await original<typeof import("@vercel/blob")>()),
  put: vi.fn(),
  get: vi.fn(),
  head: vi.fn(),
  list: vi.fn(),
  del: vi.fn(),
}));

const fixtureToken = "vercel_blob_rw_fixture-test_fake-not-a-secret";
const storeId = "store_fixture-test";
const key = "users/synthetic-owner/files/synthetic-file/object";
const prefix = "users/synthetic-owner/";
const urlFor = (pathname: string, access = "private") =>
  `https://fixture-test.${access}.blob.vercel-storage.com/${pathname}`;
const metadata = (pathname = key): HeadBlobResult => ({
  pathname,
  url: urlFor(pathname),
  downloadUrl: `${urlFor(pathname)}?download=1`,
  size: 3,
  contentType: "application/pdf",
  contentDisposition: "attachment",
  cacheControl: "private",
  uploadedAt: new Date(0),
  etag: "etag-fixture",
});
const listMetadata = (pathname = key): ListBlobResultBlob => metadata(pathname);
const putMetadata = (pathname = key): PutBlobResult => metadata(pathname);

function response(
  stream: ReadableStream<Uint8Array>,
  headers = new Headers({ "content-length": "3" }),
  blob = metadata(),
): GetBlobResult {
  return { statusCode: 200, stream, headers, blob };
}

function body(...chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

function service() {
  return createVercelBlobObjectStorageService({ token: fixtureToken, storeId });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", undefined);
});

afterEach(() => vi.unstubAllEnvs());

describe("private Vercel Blob storage", () => {
  it("requires explicit matching credentials and avoids implicit static token fallback in OIDC mode", async () => {
    expect(() => createVercelBlobObjectStorageService({})).toThrow(/configuration/i);
    expect(() =>
      createVercelBlobObjectStorageService({ token: fixtureToken, storeId: "store_other" }),
    ).toThrow(/configuration/i);

    vi.mocked(list).mockResolvedValueOnce({ blobs: [], hasMore: false });
    const oidc = createVercelBlobObjectStorageService({ storeId });
    await oidc.ensureBucket();
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ storeId, limit: 1 }));
    expect(put).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();

    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_other_synthetic");
    expect(() => createVercelBlobObjectStorageService({ storeId })).toThrow(/configuration/i);
  });

  it("puts immutable bytes under the exact opaque pathname, with private access only", async () => {
    vi.mocked(put).mockResolvedValueOnce(putMetadata());
    const store = service();
    await store.putObject({ key, body: new Uint8Array([1, 2, 3]), contentType: "application/pdf" });
    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith(
      key,
      Buffer.from([1, 2, 3]),
      expect.objectContaining({
        token: fixtureToken,
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: "application/pdf",
      }),
    );
    vi.mocked(put).mockRejectedValueOnce(new Error("secret provider URL and token"));
    await expect(store.putObject({ key, body: "same key" })).rejects.toMatchObject({
      code: "UNAVAILABLE",
      message: "Object storage operation failed",
    });
    expect(put).toHaveBeenCalledTimes(2);
  });

  it("rejects oversized writes before any network operation", async () => {
    const store = service();
    const oversized = new Uint8Array(32 * 1024 * 1024 + 1);
    await expect(store.putObject({ key, body: oversized })).rejects.toMatchObject({
      code: "BODY_LIMIT",
    });
    expect(put).not.toHaveBeenCalled();
  });

  it("cancels a stalled read at its body deadline", async () => {
    vi.useFakeTimers();
    try {
      const cancel = vi.fn();
      const stalled = new ReadableStream<Uint8Array>({ cancel });
      vi.mocked(get).mockResolvedValueOnce(response(stalled));
      const result = service()
        .getObjectBody(key)
        .catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(await result).toMatchObject({ code: "UNAVAILABLE" });
      expect(cancel).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("rejects accidental public-store or changed-path responses", async () => {
    const store = service();
    vi.mocked(put).mockResolvedValueOnce({ ...putMetadata(), url: urlFor(key, "public") });
    await expect(store.putObject({ key, body: "data" })).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
    vi.mocked(put).mockResolvedValueOnce(putMetadata(`${key}-suffix`));
    await expect(store.putObject({ key, body: "data" })).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it.each([
    "https://another.private.blob.vercel-storage.com/x",
    "//evil",
    "../other",
    "users/a/../../other",
    "users/a/%2e%2e",
    "users/a/a?secret",
    "users/a/a#fragment",
    "users/a\\path",
    "",
  ])("rejects unsafe key %s before contacting Blob", async (invalid) => {
    const store = service();
    await expect(store.putObject({ key: invalid, body: "invalid" })).rejects.toMatchObject({
      code: "INVALID_KEY",
    });
    await expect(store.getObjectBody(invalid)).rejects.toMatchObject({ code: "INVALID_KEY" });
    await expect(store.objectExists(invalid)).rejects.toMatchObject({ code: "INVALID_KEY" });
    await expect(store.deleteObject(invalid)).rejects.toMatchObject({ code: "INVALID_KEY" });
    expect(put).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
    expect(head).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });

  it("returns only the exact private content bytes, without exposing Blob URLs", async () => {
    vi.mocked(get).mockResolvedValueOnce(
      response(body(new Uint8Array([1]), new Uint8Array([2, 3]))),
    );
    const store = service();
    expect(await store.getObjectBody(key)).toEqual(new Uint8Array([1, 2, 3]));
    expect(get).toHaveBeenCalledWith(
      key,
      expect.objectContaining({ token: fixtureToken, access: "private", useCache: false }),
    );
    vi.mocked(get).mockResolvedValueOnce(null);
    await expect(store.getObjectBody(key)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("cancels oversized declared or streamed bodies and rejects mismatched lengths", async () => {
    const store = service();
    const cancel = vi.fn();
    const neverRead = new ReadableStream<Uint8Array>({ cancel });
    vi.mocked(get).mockResolvedValueOnce(response(neverRead));
    await expect(store.getObjectBody(key, 2)).rejects.toMatchObject({ code: "BODY_LIMIT" });
    expect(cancel).toHaveBeenCalledTimes(1);

    const cancelStream = vi.fn();
    const oversized = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array([1, 2, 3]));
      },
      cancel: cancelStream,
    });
    vi.mocked(get).mockResolvedValueOnce(
      response(oversized, new Headers(), { ...metadata(), size: 0 }),
    );
    await expect(store.getObjectBody(key, 4)).rejects.toMatchObject({ code: "BODY_LIMIT" });
    expect(cancelStream).toHaveBeenCalledTimes(1);

    vi.mocked(get).mockResolvedValueOnce(response(body(new Uint8Array([1, 2]))));
    await expect(store.getObjectBody(key)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });

    vi.mocked(get).mockResolvedValueOnce(
      response(body(new Uint8Array([1, 2, 3])), new Headers({ "content-length": "2" })),
    );
    await expect(store.getObjectBody(key)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("distinguishes missing objects from permission or provider failures", async () => {
    const store = service();
    vi.mocked(head).mockResolvedValueOnce(metadata());
    expect(await store.objectExists(key)).toBe(true);
    vi.mocked(head).mockRejectedValueOnce(new BlobNotFoundError());
    expect(await store.objectExists(key)).toBe(false);
    vi.mocked(head).mockRejectedValueOnce(new BlobAccessError());
    await expect(store.objectExists(key)).rejects.toMatchObject({ code: "UNAVAILABLE" });
    vi.mocked(head).mockResolvedValueOnce({ ...metadata(), url: urlFor(key, "public") });
    await expect(store.objectExists(key)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("deletes one previously verified private object using its ETag; missing is idempotent", async () => {
    const store = service();
    vi.mocked(head).mockResolvedValueOnce(metadata());
    vi.mocked(del).mockResolvedValueOnce(undefined);
    await store.deleteObject(key);
    expect(del).toHaveBeenCalledWith(
      key,
      expect.objectContaining({ token: fixtureToken, ifMatch: "etag-fixture" }),
    );
    vi.mocked(head).mockRejectedValueOnce(new BlobNotFoundError());
    await store.deleteObject(key);
    vi.mocked(head).mockResolvedValueOnce(metadata("users/another-owner/files/file/object"));
    await expect(store.deleteObject(key)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
    expect(del).toHaveBeenCalledTimes(1);
  });

  it("lists exact pathnames across cursor pages and rejects a looping cursor or out-of-prefix row", async () => {
    const second = "users/synthetic-owner/files/second/object";
    vi.mocked(list)
      .mockResolvedValueOnce({ blobs: [listMetadata()], cursor: "next", hasMore: true })
      .mockResolvedValueOnce({ blobs: [listMetadata(second)], hasMore: false });
    const store = service();
    expect(await store.listObjectKeys(prefix)).toEqual([key, second]);
    expect(list).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ token: fixtureToken, prefix, cursor: "next" }),
    );
    vi.mocked(list)
      .mockResolvedValueOnce({ blobs: [], cursor: "repeated", hasMore: true })
      .mockResolvedValueOnce({ blobs: [], cursor: "repeated", hasMore: true });
    await expect(store.listObjectKeys(prefix)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
    vi.mocked(list).mockResolvedValueOnce({
      blobs: [listMetadata("users/other/files/file/object")],
      hasMore: false,
    });
    await expect(store.listObjectKeys(prefix)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});
