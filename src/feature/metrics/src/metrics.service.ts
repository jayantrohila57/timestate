import type { Db } from "@timestate/packages-db";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { readMetricAggregate } from "./metrics.repository.js";
import type { Grain, StatsDomain, StatsFilter } from "./metrics.schema.js";

import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

type MetricReader = (
  db: Db,
  ownerId: string,
  from: Date,
  to: Date,
  bucket: Grain,
) => ReturnType<typeof readMetricAggregate>;

function floor(date: Date, bucket: Grain): Date {
  const d = new Date(date);
  d.setUTCMinutes(0, 0, 0);
  if (bucket !== "hour") d.setUTCHours(0);
  if (bucket === "week") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  if (bucket === "month") d.setUTCDate(1);
  return d;
}
function next(date: Date, bucket: Grain): Date {
  const d = new Date(date);
  if (bucket === "hour") d.setUTCHours(d.getUTCHours() + 1);
  if (bucket === "day") d.setUTCDate(d.getUTCDate() + 1);
  if (bucket === "week") d.setUTCDate(d.getUTCDate() + 7);
  if (bucket === "month") d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}
export async function getDomainStats(
  ctx: TimestateRpcContext,
  domain: StatsDomain,
  input: StatsFilter,
  read: MetricReader,
) {
  if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, `stats.${domain}`)))
    return forbiddenResponse(ctx);
  const to = new Date(input.to ?? new Date().toISOString());
  const from = new Date(input.from ?? new Date(to.getTime() - 7 * 24 * 3600 * 1000).toISOString());
  if (!(Number.isFinite(from.getTime()) && Number.isFinite(to.getTime())) || from >= to)
    return failed("Invalid UTC date range", { code: "VALIDATION_FAILED" });
  const keys: string[] = [];
  for (let date = floor(from, input.bucket); date < to; date = next(date, input.bucket)) {
    if (keys.length >= 366)
      return failed("Maximum 366 time buckets per request", { code: "VALIDATION_FAILED" });
    keys.push(date.toISOString());
  }
  const metrics = await read(ctx.database.db, ctx.user.id, from, to, input.bucket);
  const grouped = new Map(metrics.series.map((row) => [new Date(row.key).toISOString(), row]));
  return success({
    domain,
    from: from.toISOString(),
    to: to.toISOString(),
    bucket: input.bucket,
    totalCount: metrics.total.count,
    totalBytes: metrics.total.bytes,
    series: keys.map((key) => {
      const row = grouped.get(key);
      return { key, count: row?.count ?? 0, bytes: row?.bytes ?? "0" };
    }),
    breakdown: metrics.breakdown,
  });
}
