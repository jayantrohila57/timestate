import type { PgBoss } from "./client.js";

export async function pingQueue(boss: PgBoss): Promise<void> {
  const installed = await boss.isInstalled();
  if (!installed) {
    throw new Error("pg-boss schema is not installed (run startPgBoss first)");
  }
}
