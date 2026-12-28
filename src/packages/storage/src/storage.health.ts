import { ListBucketsCommand, type S3Client } from "@aws-sdk/client-s3";

import { ERROR_CODES, type Result, toProblem, tryAsync } from "@timestate/packages-errors";

export async function pingS3(client: S3Client): Promise<Result<void>> {
  return tryAsync(
    async () => {
      await client.send(new ListBucketsCommand({}));
    },
    (err) => toProblem(ERROR_CODES.STORAGE_PING_FAILED, "object storage ping failed", err),
  );
}
