import { sql } from "drizzle-orm";
import type { Db } from "./db.types.js";

export async function pingDb(db: Db): Promise<void> {
  await db.execute(sql`SELECT 1`);
}
