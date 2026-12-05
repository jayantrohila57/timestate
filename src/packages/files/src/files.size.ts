import prettyBytes from "pretty-bytes";

/** Human-readable size (e.g. `1.4 MB`). */
export function formatFileSize(bytes: number, options?: { binary?: boolean }): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new RangeError("bytes must be a non-negative finite number");
  }
  return prettyBytes(bytes, { binary: options?.binary ?? true });
}
