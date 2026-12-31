import type { ObjectStorageService } from "@timestate/feature-object-storage";

import { setSafeSpanFields, withSafeSpan } from "@timestate/packages-logger";

/** Instrument operations, never object names, contents, signed URLs or credentials. */
export function tracedObjectStorage(
  storage: ObjectStorageService,
  provider: "s3" | "blob",
): ObjectStorageService {
  const fields = { provider, module: "storage" };
  return {
    bucket: storage.bucket,
    ensureBucket: () => withSafeSpan("storage.ensure", fields, () => storage.ensureBucket()),
    ping: () => withSafeSpan("storage.ping", fields, () => storage.ping()),
    putObject: (params) =>
      withSafeSpan(
        "storage.put",
        {
          ...fields,
          bytes:
            typeof params.body === "string"
              ? Buffer.byteLength(params.body)
              : params.body.byteLength,
        },
        () => storage.putObject(params),
      ),
    getObjectBody: (key, maxBytes) =>
      withSafeSpan("storage.get", fields, async (span) => {
        const bytes = await storage.getObjectBody(key, maxBytes);
        setSafeSpanFields(span, { bytes: bytes.byteLength });
        return bytes;
      }),
    deleteObject: (key) => withSafeSpan("storage.delete", fields, () => storage.deleteObject(key)),
    objectExists: (key) => withSafeSpan("storage.exists", fields, () => storage.objectExists(key)),
    listObjectKeys: (prefix) =>
      withSafeSpan("storage.list", fields, async (span) => {
        const keys = await storage.listObjectKeys(prefix);
        setSafeSpanFields(span, { count: keys.length });
        return keys;
      }),
  };
}
