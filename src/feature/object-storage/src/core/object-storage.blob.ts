import type {
  CreateVercelBlobObjectStorageServiceOptions,
  ObjectStorageService,
  PutObjectParams,
} from "../types/object-storage.types.js";

import { BlobNotFoundError, del, get, head, type ListBlobResult, list, put } from "@vercel/blob";

import {
  checkObjectBodySize,
  ObjectStorageError,
  objectBodyLimit,
  readBoundedObjectBody,
} from "./object-storage.body.js";

const pageSize = 1_000;
const maxPages = 100;
const timeoutMs = 60_000;

/** Only opaque relative pathnames, never URLs, traversal, query strings or encoded segments. */
function assertBlobKey(key: string, prefix = false) {
  const path = prefix && key.endsWith("/") ? key.slice(0, -1) : key;
  if (prefix && key === "") return;
  if (
    key.length > 950 ||
    !path ||
    path
      .split("/")
      .some((part) => part === "." || part === ".." || !/^[A-Za-z0-9._-]+$/u.test(part))
  )
    throw new ObjectStorageError("INVALID_KEY");
}

function normalizeStoreId(value: string) {
  const normalized = value.replace(/^store_/u, "").toLowerCase();
  if (!(normalized && /^[a-z0-9-]+$/u.test(normalized)))
    throw new ObjectStorageError("CONFIGURATION");
  return normalized;
}

/** 3.0.1 resolves store identity from the fourth segment of a read/write token. */
function tokenStoreId(token: string) {
  if (!token.startsWith("vercel_blob_rw_")) throw new ObjectStorageError("CONFIGURATION");
  const id = token.split("_")[3];
  if (!id) throw new ObjectStorageError("CONFIGURATION");
  return normalizeStoreId(id);
}

export function createVercelBlobObjectStorageService(
  options: CreateVercelBlobObjectStorageServiceOptions,
): ObjectStorageService {
  const token = options.token?.trim();
  const storeId = options.storeId?.trim();
  const fromToken = token ? tokenStoreId(token) : null;
  const expectedStore = storeId ? normalizeStoreId(storeId) : fromToken;
  if (!expectedStore || (fromToken && fromToken !== expectedStore))
    throw new ObjectStorageError("CONFIGURATION");

  // With storeId-only auth, SDK 3.0.1 prefers rotating Vercel OIDC credentials but otherwise
  // falls back to an ambient read/write token. Require any static token to be explicitly selected.
  if (!token && process.env["BLOB_READ_WRITE_TOKEN"]?.trim())
    throw new ObjectStorageError("CONFIGURATION");

  const auth = token ? { token } : { storeId: storeId ?? "" };
  const command = () => ({ ...auth, abortSignal: AbortSignal.timeout(timeoutMs) });
  const verifyMetadata = (blob: { url: string; pathname: string }, key?: string) => {
    let url: URL;
    try {
      url = new URL(blob.url);
    } catch {
      throw new ObjectStorageError("INVALID_RESPONSE");
    }
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname !== `${expectedStore}.private.blob.vercel-storage.com` ||
      (key !== undefined && blob.pathname !== key)
    )
      throw new ObjectStorageError("INVALID_RESPONSE");
  };
  async function safe<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof ObjectStorageError) throw error;
      if (error instanceof BlobNotFoundError) throw new ObjectStorageError("NOT_FOUND");
      throw new ObjectStorageError("UNAVAILABLE");
    }
  }
  async function lookup(key: string) {
    assertBlobKey(key);
    try {
      const blob = await head(key, command());
      verifyMetadata(blob, key);
      return blob;
    } catch (error) {
      // Only a genuine missing object is absent. Invalid credentials, service errors and
      // accidental public-store metadata fail closed instead of being mistaken for absence.
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }
  }
  async function ping() {
    await safe(async () => {
      const result = await list({ ...command(), limit: 1 });
      for (const blob of result.blobs) verifyMetadata(blob);
    });
  }
  async function listPage(prefix: string, cursor?: string) {
    const result: ListBlobResult = await list({
      ...command(),
      limit: pageSize,
      ...(prefix ? { prefix } : {}),
      ...(cursor ? { cursor } : {}),
    });
    return {
      keys: result.blobs.map((blob) => {
        verifyMetadata(blob);
        assertBlobKey(blob.pathname);
        if (!blob.pathname.startsWith(prefix)) throw new ObjectStorageError("INVALID_RESPONSE");
        return blob.pathname;
      }),
      cursor: result.cursor,
      hasMore: result.hasMore,
    };
  }

  return {
    bucket: storeId ?? "vercel-blob",
    ensureBucket: ping,
    ping,
    async putObject(params: PutObjectParams) {
      assertBlobKey(params.key);
      checkObjectBodySize(params.body);
      await safe(async () => {
        // Never let an externally supplied filename or a public URL determine a pathname.
        const body = typeof params.body === "string" ? params.body : Buffer.from(params.body);
        const stored = await put(params.key, body, {
          ...command(),
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: false,
          contentType: params.contentType ?? "application/octet-stream",
        });
        verifyMetadata(stored, params.key);
      });
    },
    async getObjectBody(key: string, maxBytes?: number) {
      assertBlobKey(key);
      const limit = objectBodyLimit(maxBytes);
      return safe(async () => {
        const result = await get(key, { ...command(), access: "private", useCache: false });
        if (result === null) throw new ObjectStorageError("NOT_FOUND");
        if (result.statusCode !== 200 || !result.stream)
          throw new ObjectStorageError("INVALID_RESPONSE");
        try {
          verifyMetadata(result.blob, key);
          const header = result.headers.get("content-length");
          let expected: number | undefined;
          if (header !== null) {
            if (!/^\d+$/u.test(header) || Number(header) !== result.blob.size)
              throw new ObjectStorageError("INVALID_RESPONSE");
            expected = Number(header);
          }
          return await readBoundedObjectBody(result.stream, limit, expected);
        } catch (error) {
          void result.stream.cancel().catch(() => undefined);
          throw error;
        }
      });
    },
    async deleteObject(key: string) {
      await safe(async () => {
        const existing = await lookup(key);
        if (existing === null) return;
        if (!existing.etag) throw new ObjectStorageError("INVALID_RESPONSE");
        try {
          await del(key, { ...command(), ifMatch: existing.etag });
        } catch (error) {
          if (!(error instanceof BlobNotFoundError)) throw error;
        }
      });
    },
    async objectExists(key: string) {
      return safe(async () => (await lookup(key)) !== null);
    },
    async listObjectKeys(prefix = "") {
      assertBlobKey(prefix, true);
      return safe(async () => {
        const keys = new Set<string>();
        let cursor: string | undefined;
        const seen = new Set<string>();
        for (let page = 0; page < maxPages; page++) {
          const result: Awaited<ReturnType<typeof listPage>> = await listPage(prefix, cursor);
          for (const key of result.keys) keys.add(key);
          if (!result.hasMore) return [...keys];
          cursor = result.cursor;
          if (!cursor || seen.has(cursor)) throw new ObjectStorageError("INVALID_RESPONSE");
          seen.add(cursor);
        }
        throw new ObjectStorageError("LIST_LIMIT");
      });
    },
  };
}
