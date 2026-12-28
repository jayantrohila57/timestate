import type { Database } from "@timestate/packages-db";
import type { Result } from "@timestate/packages-errors";

import { pingDb } from "@timestate/packages-db";

export const dbRepository = {
  ping(database: Database): Promise<Result<void>> {
    return pingDb(database.db);
  },
};
