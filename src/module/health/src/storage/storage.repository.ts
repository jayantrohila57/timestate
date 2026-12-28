import type { Result } from "@timestate/packages-errors";
import type { S3Client } from "@timestate/packages-storage";

import { pingS3 } from "@timestate/packages-storage";

export const storageRepository = {
  ping(s3: S3Client): Promise<Result<void>> {
    return pingS3(s3);
  },
};
