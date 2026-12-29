/** Bounded in-memory document reads; individual file uploads remain limited by the product policy. */
export const maxObjectBodyBytes = 32 * 1024 * 1024;

export type ObjectStorageErrorCode =
  | "CONFIGURATION"
  | "INVALID_KEY"
  | "BODY_LIMIT"
  | "LIST_LIMIT"
  | "NOT_FOUND"
  | "INVALID_RESPONSE"
  | "UNAVAILABLE";

const messages: Record<ObjectStorageErrorCode, string> = {
  CONFIGURATION: "Object storage configuration is invalid",
  INVALID_KEY: "Storage object key is invalid",
  BODY_LIMIT: "Storage object exceeds the permitted size",
  LIST_LIMIT: "Storage listing exceeds the permitted size",
  NOT_FOUND: "Storage object was not found",
  INVALID_RESPONSE: "Storage object response could not be verified",
  UNAVAILABLE: "Object storage operation failed",
};

/** Safe, provider-independent errors: never expose credential, provider URL or object path. */
export class ObjectStorageError extends Error {
  constructor(readonly code: ObjectStorageErrorCode) {
    super(messages[code]);
    this.name = "ObjectStorageError";
  }
}

export function objectBodyLimit(requested = maxObjectBodyBytes) {
  if (!Number.isSafeInteger(requested) || requested < 0 || requested > maxObjectBodyBytes)
    throw new ObjectStorageError("BODY_LIMIT");
  return requested;
}

export function checkObjectBodySize(body: Uint8Array | string) {
  const size = typeof body === "string" ? Buffer.byteLength(body, "utf8") : body.byteLength;
  if (size > maxObjectBodyBytes) throw new ObjectStorageError("BODY_LIMIT");
}

export async function readBoundedObjectBody(
  stream: ReadableStream<Uint8Array>,
  limit: number,
  expectedBytes?: number,
): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => undefined);
  }, 60_000);
  timer.unref();
  try {
    if (
      expectedBytes !== undefined &&
      (!Number.isSafeInteger(expectedBytes) || expectedBytes < 0 || expectedBytes > limit)
    ) {
      throw new ObjectStorageError("BODY_LIMIT");
    }
    for (;;) {
      const next = await reader.read();
      if (expired) throw new ObjectStorageError("UNAVAILABLE");
      if (next.done) break;
      if (!(next.value instanceof Uint8Array)) throw new ObjectStorageError("INVALID_RESPONSE");
      if (next.value.byteLength === 0) continue;
      size += next.value.byteLength;
      if (size > limit) throw new ObjectStorageError("BODY_LIMIT");
      chunks.push(next.value);
    }
    if (expectedBytes !== undefined && size !== expectedBytes)
      throw new ObjectStorageError("INVALID_RESPONSE");
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return body;
  } catch (error) {
    // Cancel without retaining a provider error whose message may contain private details.
    void reader.cancel().catch(() => undefined);
    if (error instanceof ObjectStorageError) throw error;
    throw new ObjectStorageError("UNAVAILABLE");
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
  }
}
