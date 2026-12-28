import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readAuthStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select created_at at time zone 'UTC' as occurred_at,0::bigint as bytes,'session' as dimension from session where user_id=${ownerId}`;
  return readMetricAggregate(db, source, from, to, bucket);
}
