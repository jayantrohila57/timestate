import type { PgBoss } from "./queue.types.js";

export async function pingQueue(boss: PgBoss): Promise<void> {
  const installed = await boss.isInstalled();
  if (!installed) {
    throw new Error("pg-boss schema is not installed (run startPgBoss first)");
  }
}
