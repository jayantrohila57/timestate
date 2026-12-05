import type { S3Client } from "@timestate/packages-storage";
import { pingS3 } from "@timestate/packages-storage";

export const storageRepository = {
  async ping(s3: S3Client): Promise<void> {
    await pingS3(s3);
  },
};
