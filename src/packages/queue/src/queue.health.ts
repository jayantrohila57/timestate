import type { PgBoss } from "./queue.types.js";

import { ERROR_CODES, fail, ok, type Result } from "@timestate/packages-errors";

export async function pingQueue(boss: PgBoss): Promise<Result<void>> {
  const installed = await boss.isInstalled();
  if (!installed) {
    return fail({
      code: ERROR_CODES.QUEUE_SCHEMA_MISSING,
      message: "pg-boss schema is not installed (run startPgBoss first)",
    });
  }
  return ok(undefined);
}
