import type { UploadedFilePolicy } from "@timestate/packages-files";

/** Default upload policy for phase-6 private file wiring (tightened per product in phase 9+). */
export const defaultPrivateFileUploadPolicy: UploadedFilePolicy = {
  maxSizeBytes: 10 * 1024 * 1024,
  allowedMimeTypes: ["image/png", "image/jpeg", "application/pdf", "text/plain"],
  allowedExtensions: ["png", "jpg", "jpeg", "pdf", "txt"],
};
