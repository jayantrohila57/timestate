import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readFileStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select created_at as occurred_at,size_bytes as bytes,case lower(split_part(file_name,'.',-1)) when 'jpg' then 'jpeg' when 'tif' then 'tiff' else lower(split_part(file_name,'.',-1)) end as dimension from private_file where owner_id=${ownerId} and deleted_at is null`;
  return readMetricAggregate(db, source, from, to, bucket);
}
