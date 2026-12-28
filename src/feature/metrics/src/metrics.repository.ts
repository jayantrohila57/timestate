import type { Db } from "@timestate/packages-db";
import type { Grain } from "./metrics.schema.js";

import { type SQL, sql } from "drizzle-orm";

type Row = { key: string; count: string; bytes: string };
function rows(data: unknown): Row[] {
  if (!data || typeof data !== "object" || !("rows" in data) || !Array.isArray(data.rows))
    throw new Error("Invalid stats query result");
  return data.rows.map((row) => {
    if (
      !row ||
      typeof row.key !== "string" ||
      typeof row.count !== "string" ||
      typeof row.bytes !== "string"
    )
      throw new Error("Invalid stats row");
    return { key: row.key, count: row.count, bytes: row.bytes };
  });
}
function toData(row: Row) {
  const count = Number(row.count);
  if (!Number.isSafeInteger(count)) throw new Error("Stat count outside safe range");
  return { key: row.key, count, bytes: row.bytes };
}
export async function readMetricAggregate(
  db: Db,
  source: SQL,
  from: Date,
  to: Date,
  bucket: Grain,
) {
  const base = source;
  const where = sql`occurred_at >= ${from.toISOString()}::timestamptz and occurred_at < ${to.toISOString()}::timestamptz`;
  const aggregate = sql`count(*)::text as count,coalesce(sum(bytes),0)::text as bytes`;
  const groupKey = sql`to_char(date_trunc(${bucket},occurred_at at time zone 'UTC'),'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;
  const [series, breakdown, total] = await Promise.all([
    db.execute(
      sql`select ${groupKey} as key,${aggregate} from (${base}) s where ${where} group by 1 order by 1`,
    ),
    db.execute(
      sql`select dimension as key,${aggregate} from (${base}) s where ${where} group by 1 order by 1`,
    ),
    db.execute(sql`select 'total' as key,${aggregate} from (${base}) s where ${where}`),
  ]);
  return {
    series: rows(series).map(toData),
    breakdown: rows(breakdown).map(toData),
    total: toData(rows(total)[0] ?? { key: "total", count: "0", bytes: "0" }),
  };
}
