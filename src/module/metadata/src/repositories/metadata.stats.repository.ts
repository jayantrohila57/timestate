import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readMetadataStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select coalesce(m.updated_at,f.created_at) as occurred_at,0::bigint as bytes,coalesce(m.status,'not_inspected') as dimension from private_file f left join private_file_metadata m on m.file_id=f.id where f.owner_id=${ownerId} and f.deleted_at is null`;
  return readMetricAggregate(db, source, from, to, bucket);
}
