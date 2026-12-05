export type DetectedFileType = {
  readonly ext: string;
  readonly mime: string;
};

export type FileMetadata = {
  readonly name: string;
  readonly extension: string;
  readonly mimeType: string | null;
  readonly sizeBytes: number;
  readonly lastModified: Date | null;
};

export type ByteSource = Uint8Array | ArrayBuffer | Buffer;

export type FileValidationIssue = {
  readonly code: string;
  readonly message: string;
};

export type FileValidationResult =
  | { readonly valid: true }
  | { readonly valid: false; readonly issues: readonly FileValidationIssue[] };

export type UploadedFilePolicy = {
  readonly maxSizeBytes: number;
  readonly allowedMimeTypes?: readonly string[];
  readonly allowedExtensions?: readonly string[];
};
