import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

export type CreateDbOptions = {
  connectionString: string;
  pool?: Omit<pg.PoolConfig, "connectionString">;
};

export type Db = NodePgDatabase<typeof schema>;

export type Database = {
  db: Db;
  pool: pg.Pool;
};

export function createDb(options: CreateDbOptions): Database {
  const pool = new pg.Pool({
    connectionString: options.connectionString,
    ...options.pool,
  });
  const db = drizzle({ client: pool, schema });
  return { db, pool };
}

export async function closeDb(database: Database): Promise<void> {
  await database.pool.end();
}
