import type { CreatePgBossOptions, PgBossStartOptions } from "./queue.types.js";

import { PgBoss } from "pg-boss";

export function createPgBoss(connectionString: string): PgBoss;
export function createPgBoss(options: CreatePgBossOptions): PgBoss;
export function createPgBoss(connectionStringOrOptions: string | CreatePgBossOptions): PgBoss {
  if (typeof connectionStringOrOptions === "string") {
    return new PgBoss(connectionStringOrOptions);
  }
  const { connectionString, boss } = connectionStringOrOptions;
  return new PgBoss({ connectionString, ...boss });
}

export async function startPgBoss(boss: PgBoss, options?: PgBossStartOptions): Promise<PgBoss> {
  await boss.start(options);
  return boss;
}

export async function stopPgBoss(boss: PgBoss): Promise<void> {
  await boss.stop();
}
