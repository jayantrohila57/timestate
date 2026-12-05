import type { Database } from "@timestate/packages-db";
import { pingDb } from "@timestate/packages-db";

export const dbRepository = {
  async ping(database: Database): Promise<void> {
    await pingDb(database.db);
  },
};
