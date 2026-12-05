import { sql } from "drizzle-orm";
import type { Db } from "./client.js";

export async function pingDb(db: Db): Promise<void> {
  await db.execute(sql`SELECT 1`);
}
