import type { S3Client } from "@aws-sdk/client-s3";

export type CreateObjectStorageServiceOptions = {
  client: S3Client;
  bucket: string;
};

export type PutObjectParams = {
  key: string;
  body: Uint8Array | Buffer | string;
  contentType?: string;
};

export type ObjectStorageService = {
  bucket: string;
  ensureBucket(): Promise<void>;
  putObject(params: PutObjectParams): Promise<void>;
  getObjectBody(key: string): Promise<Uint8Array>;
  deleteObject(key: string): Promise<void>;
  objectExists(key: string): Promise<boolean>;
  listObjectKeys(prefix?: string): Promise<string[]>;
};
