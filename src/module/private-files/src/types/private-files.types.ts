import type { ObjectStorageService } from "@timestate/feature-object-storage";
import type { FileValidationResult, UploadedFilePolicy } from "@timestate/packages-files";

export type PrivateFileRecord = {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly sha256Hex: string;
  readonly createdAt: Date;
};

export type PrivateFileStore = {
  save(record: PrivateFileRecord): void | Promise<void>;
  findById(fileId: string): PrivateFileRecord | undefined | Promise<PrivateFileRecord | undefined>;
};

export type CreatePrivateFileServiceOptions = {
  readonly objectStorage: ObjectStorageService;
  readonly store: PrivateFileStore;
  readonly policy: UploadedFilePolicy;
  readonly validate?: (input: {
    fileName: string;
    declaredMimeType: string;
    body: Uint8Array;
  }) => Promise<FileValidationResult>;
};
