import type { Database } from "@timestate/packages-db";
import { pingDb } from "@timestate/packages-db";
import type { S3Client } from "@timestate/packages-storage";
import { pingS3 } from "@timestate/packages-storage";

export const healthRepository = {
  async pingDatabase(database: Database): Promise<void> {
    await pingDb(database.db);
  },

  async pingStorage(s3: S3Client): Promise<void> {
    await pingS3(s3);
  },
};
