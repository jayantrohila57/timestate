import { ListBucketsCommand, type S3Client } from "@aws-sdk/client-s3";

export async function pingS3(client: S3Client): Promise<void> {
  await client.send(new ListBucketsCommand({}));
}
