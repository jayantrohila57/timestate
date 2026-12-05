import { fail, ok, type Result } from "@timestate/packages-errors";
import type { PgBoss } from "./queue.types.js";

export async function pingQueue(boss: PgBoss): Promise<Result<void>> {
  const installed = await boss.isInstalled();
  if (!installed) {
    return fail({
      code: "QUEUE_SCHEMA_MISSING",
      message: "pg-boss schema is not installed (run startPgBoss first)",
    });
  }
  return ok(undefined);
}
