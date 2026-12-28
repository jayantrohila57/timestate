import type { CreateDbOptions, Database } from "./db.types.js";

import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "./db.schema.js";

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
