import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readCategoryStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select coalesce(c.updated_at,f.created_at) as occurred_at,0::bigint as bytes,coalesce(c.category,'uncategorized') as dimension from private_file f left join file_category c on c.file_id=f.id and c.owner_id=f.owner_id where f.owner_id=${ownerId} and f.deleted_at is null`;
  return readMetricAggregate(db, source, from, to, bucket);
}
