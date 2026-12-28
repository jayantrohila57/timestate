import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readActivityStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select occurred_at,0::bigint as bytes,coalesce(metadata->>'outcome','unknown') as dimension from audit_log where actor_id=${ownerId}`;
  return readMetricAggregate(db, source, from, to, bucket);
}
