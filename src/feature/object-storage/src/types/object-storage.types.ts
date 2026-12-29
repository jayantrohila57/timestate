import type { S3Client } from "@aws-sdk/client-s3";

export type CreateObjectStorageServiceOptions = {
  client: S3Client;
  bucket: string;
};

export type CreateVercelBlobObjectStorageServiceOptions = {
  /** Explicit read/write credentials; use only for a private store. */
  token?: string | undefined;
  /** Store identity for Vercel's per-request OIDC credentials. */
  storeId?: string | undefined;
};

export type PutObjectParams = {
  key: string;
  body: Uint8Array | Buffer | string;
  contentType?: string;
};

export type ObjectStorageService = {
  bucket: string;
  /** Provision MinIO locally; verify access without provisioning for an existing Blob store. */
  ensureBucket(): Promise<void>;
  /** Read-only reachability/permission check for the configured storage provider. */
  ping(): Promise<void>;
  putObject(params: PutObjectParams): Promise<void>;
  getObjectBody(key: string, maxBytes?: number): Promise<Uint8Array>;
  deleteObject(key: string): Promise<void>;
  objectExists(key: string): Promise<boolean>;
  listObjectKeys(prefix?: string): Promise<string[]>;
};
