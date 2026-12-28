import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readUploadStats(db: Db, ownerId: string, from: Date, to: Date, bucket: Grain) {
  const source = sql`select created_at as occurred_at,received_bytes as bytes,status as dimension from file_upload where owner_id=${ownerId}`;
  return readMetricAggregate(db, source, from, to, bucket);
}
