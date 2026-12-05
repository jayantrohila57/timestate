import { type ConstructorOptions, PgBoss } from "pg-boss";

export type { PgBoss };

export type PgBossStartOptions = Parameters<PgBoss["start"]>[0];

export type CreatePgBossOptions = {
  connectionString: string;
  boss?: Omit<ConstructorOptions, "connectionString">;
};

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
