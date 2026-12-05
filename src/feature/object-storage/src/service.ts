import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";

export type CreateObjectStorageServiceOptions = {
  client: S3Client;
  bucket: string;
};

export type PutObjectParams = {
  key: string;
  body: Uint8Array | Buffer | string;
  contentType?: string;
};

function httpStatus(error: unknown): number | undefined {
  return (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
}

export function createObjectStorageService(options: CreateObjectStorageServiceOptions) {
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

    async putObject(params: PutObjectParams): Promise<void> {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: params.key,
          Body: params.body,
          ContentType: params.contentType,
        }),
      );
    },

    async getObjectBody(key: string): Promise<Uint8Array> {
      const out = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!out.Body) {
        throw new Error(`Empty response body for key: ${key}`);
      }
      return out.Body.transformToByteArray();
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
      const out = await client.send(
        new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix || undefined }),
      );
      return (out.Contents ?? [])
        .map((item) => item.Key)
        .filter((key): key is string => key != null);
    },
  };
}

export type ObjectStorageService = ReturnType<typeof createObjectStorageService>;
