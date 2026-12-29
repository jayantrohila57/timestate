import type {
  CreateObjectStorageServiceOptions,
  ObjectStorageService,
  PutObjectParams,
} from "../types/object-storage.types.js";

import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  type ListObjectsV2CommandOutput,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import {
  checkObjectBodySize,
  ObjectStorageError,
  objectBodyLimit,
  readBoundedObjectBody,
} from "./object-storage.body.js";

function httpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  return (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
}

function listKeys(page: ListObjectsV2CommandOutput, prefix: string): string[] {
  return (page.Contents ?? []).map((item) => {
    if (!(item.Key && item.Key.startsWith(prefix)))
      throw new ObjectStorageError("INVALID_RESPONSE");
    return item.Key;
  });
}

export function createObjectStorageService(
  options: CreateObjectStorageServiceOptions,
): ObjectStorageService {
  const { client, bucket } = options;

  return {
    bucket,

    async ensureBucket(): Promise<void> {
      try {
        await client.send(new HeadBucketCommand({ Bucket: bucket }));
      } catch (error: unknown) {
        const status = httpStatus(error);
        if (status === 404) {
          await client.send(new CreateBucketCommand({ Bucket: bucket }));
          return;
        }
        throw error;
      }
    },

    async ping(): Promise<void> {
      await client.send(new HeadBucketCommand({ Bucket: bucket }));
    },

    async putObject(params: PutObjectParams): Promise<void> {
      checkObjectBodySize(params.body);
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: params.key,
          Body: params.body,
          ContentType: params.contentType,
          IfNoneMatch: "*",
        }),
      );
    },

    async getObjectBody(key: string, maxBytes?: number): Promise<Uint8Array> {
      const limit = objectBodyLimit(maxBytes);
      const out = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!out.Body) throw new ObjectStorageError("INVALID_RESPONSE");
      return readBoundedObjectBody(out.Body.transformToWebStream(), limit, out.ContentLength);
    },

    async deleteObject(key: string): Promise<void> {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },

    async objectExists(key: string): Promise<boolean> {
      try {
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return true;
      } catch (error: unknown) {
        if (httpStatus(error) === 404) {
          return false;
        }
        throw error;
      }
    },

    async listObjectKeys(prefix = ""): Promise<string[]> {
      const keys = new Set<string>();
      const seen = new Set<string>();
      let cursor: string | undefined;
      for (let page = 0; page < 100; page++) {
        const out: ListObjectsV2CommandOutput = await client.send(
          new ListObjectsV2Command({
            Bucket: bucket,
            Prefix: prefix || undefined,
            ContinuationToken: cursor,
            MaxKeys: 1000,
          }),
        );
        for (const key of listKeys(out, prefix)) keys.add(key);
        if (!out.IsTruncated) return [...keys];
        cursor = out.NextContinuationToken;
        if (!cursor || seen.has(cursor)) throw new ObjectStorageError("INVALID_RESPONSE");
        seen.add(cursor);
      }
      throw new ObjectStorageError("LIST_LIMIT");
    },
  };
}
