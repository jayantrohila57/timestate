import type { Db } from "./db.types.js";

import { sql } from "drizzle-orm";

import { ERROR_CODES, type Result, toProblem, tryAsync } from "@timestate/packages-errors";

export async function pingDb(db: Db): Promise<Result<void>> {
  return tryAsync(
    async () => {
      await db.execute(sql`SELECT 1`);
    },
    (err) => toProblem(ERROR_CODES.DB_PING_FAILED, "database ping failed", err),
  );
}
