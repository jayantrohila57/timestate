import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type pg from "pg";
import type { z } from "zod";
import type { databaseUrlSchema } from "./db.env.js";
import type * as schema from "./db.schema.js";

export type CreateDbOptions = {
  connectionString: string;
  pool?: Omit<pg.PoolConfig, "connectionString">;
};

export type Db = NodePgDatabase<typeof schema>;

export type Database = {
  db: Db;
  pool: pg.Pool;
};

export type DatabaseUrl = z.infer<typeof databaseUrlSchema>;
