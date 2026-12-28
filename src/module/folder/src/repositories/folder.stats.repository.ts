import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readFolderStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select created_at as occurred_at,0::bigint as bytes,case when parent_id is null then 'root' else 'nested' end as dimension from private_folder where owner_id=${ownerId} and deleted_at is null`;
  return readMetricAggregate(db, source, from, to, bucket);
}
