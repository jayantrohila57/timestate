/** Default read chunk size for stream helpers (64 KiB). */
export const DEFAULT_CHUNK_SIZE_BYTES = 64 * 1024;

/** Shorthand for validation error codes. */
export const FILE_VALIDATION_CODE = {
  tooLarge: "FILE_TOO_LARGE",
  mimeNotAllowed: "MIME_NOT_ALLOWED",
  extensionNotAllowed: "EXTENSION_NOT_ALLOWED",
  mimeMismatch: "MIME_MISMATCH",
} as const;
