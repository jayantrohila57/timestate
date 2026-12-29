import type { Grain } from "@timestate/feature-metrics/schemas";
import type { Db } from "@timestate/packages-db";

import { sql } from "drizzle-orm";

import { readMetricAggregate } from "@timestate/feature-metrics";

export function readNotificationStats(
  db: Db,
  ownerId: string,
  from: Date,
  to: Date,
  bucket: Grain,
) {
  const source = sql`select created_at as occurred_at,0::bigint as bytes,case when read_at is null then 'unread' else 'read' end as dimension from user_notification where owner_id=${ownerId} and inbox_visible=true`;
  return readMetricAggregate(db, source, from, to, bucket);
}
