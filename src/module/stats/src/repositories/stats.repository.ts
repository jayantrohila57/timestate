import type { Db } from "@timestate/packages-db";
import type { Grain, StatsDomain } from "../schema/stats.schema.js";

import { type SQL, sql } from "drizzle-orm";

function source(domain: StatsDomain, ownerId: string): SQL {
  switch (domain) {
    case "files":
      return sql`select created_at as occurred_at,size_bytes as bytes,case lower(split_part(file_name,'.',-1)) when 'jpg' then 'jpeg' when 'tif' then 'tiff' else lower(split_part(file_name,'.',-1)) end as dimension from private_file where owner_id=${ownerId} and deleted_at is null`;
    case "folders":
      return sql`select created_at as occurred_at,0::bigint as bytes,case when parent_id is null then 'root' else 'nested' end as dimension from private_folder where owner_id=${ownerId} and deleted_at is null`;
    case "uploads":
      return sql`select created_at as occurred_at,received_bytes as bytes,status as dimension from file_upload where owner_id=${ownerId}`;
    case "activities":
      return sql`select occurred_at,0::bigint as bytes,coalesce(metadata->>'outcome','unknown') as dimension from audit_log where actor_id=${ownerId}`;
    case "notifications":
      return sql`select created_at as occurred_at,0::bigint as bytes,case when read_at is null then 'unread' else 'read' end as dimension from user_notification where owner_id=${ownerId}`;
    case "auth":
      return sql`select created_at at time zone 'UTC' as occurred_at,0::bigint as bytes,'session' as dimension from session where user_id=${ownerId}`;
    case "categories":
      return sql`select coalesce(c.updated_at,f.created_at) as occurred_at,0::bigint as bytes,coalesce(c.category,'uncategorized') as dimension from private_file f left join file_category c on c.file_id=f.id and c.owner_id=f.owner_id where f.owner_id=${ownerId} and f.deleted_at is null`;
    case "tags":
      return sql`select created_at as occurred_at,0::bigint as bytes,'tag' as dimension from file_tag where owner_id=${ownerId}`;
    case "metadata":
      return sql`select coalesce(m.updated_at,f.created_at) as occurred_at,0::bigint as bytes,coalesce(m.status,'not_inspected') as dimension from private_file f left join private_file_metadata m on m.file_id=f.id where f.owner_id=${ownerId} and f.deleted_at is null`;
    case "audits":
      return sql`select occurred_at,0::bigint as bytes,coalesce(metadata->>'outcome','unknown') as dimension from audit_log`;
  }
}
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
export async function readStats(
  db: Db,
  domain: StatsDomain,
  ownerId: string,
  from: Date,
  to: Date,
  bucket: Grain,
) {
  const base = source(domain, ownerId);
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
