import type { Db } from "@timestate/packages-db";
import type { SQL } from "drizzle-orm";
import type { FeedListFilter, FeedStatsFilter } from "../schema/activity.feed.schema.js";

import { sql } from "drizzle-orm";

import {
  aiActivityActions,
  feedAuditActions,
  feedCategoryIds,
  feedCounts,
  feedItem,
  feedListData,
  feedOutcome,
  feedStatsData,
} from "../schema/activity.feed.schema.js";

const inList = (column: SQL, values: readonly string[]) =>
  values.length
    ? sql`${column} in (${sql.join(
        values.map((value) => sql`${value}`),
        sql`, `,
      )})`
    : sql`false`;
const auditAction = sql`a.action_id`;
const knownActions = Object.values(feedAuditActions).flat();
const classifyAudit = sql`case
  when ${inList(auditAction, feedAuditActions.mcp)} then 'mcp'
  when ${inList(auditAction, feedAuditActions.ai)} then 'ai'
  when ${inList(auditAction, feedAuditActions.resource)} then 'resource'
  when ${inList(auditAction, feedAuditActions.account)} then 'account'
  else 'other' end`;
const aiOperation = sql`s.operation`;
const safeResources = [
  "auth",
  "file",
  "folder",
  "upload",
  "import",
  "importitem",
  "metadata",
  "category",
  "tag",
  "filetags",
  "notification",
  "browser-preference",
  "user",
  "session",
  "role",
  "deviceauthorization",
  "mcp",
];

/** Both branches independently enforce the authenticated owner. Never select raw metadata or financial payloads. */
function source(ownerId: string) {
  return sql`
    select 'audit:' || a.id as id, 'audit' as source, ${classifyAudit} as category,
      case when a.action_id='invoke.mcp' then 'mcp' else 'owner' end as actor,
      case when a.action_id='invoke.mcp' then a.metadata->>'tool' else null end as tool,
      case when ${inList(auditAction, knownActions)} then a.action_id else 'other.activity' end as action_id,
      a.occurred_at,
      case when a.metadata->>'outcome' in ('success','failed','error') then a.metadata->>'outcome' else 'recorded' end as outcome,
      case when ${inList(sql`a.target_type`, safeResources)} then a.target_type else null end as resource,
      case when a.action_id='report.preferencechange' then a.target_id else null end as preference,
      case when a.action_id='readall.notification' then a.metadata->>'count'
           when a.action_id in ('revoke.ownsessions','revoke.usersessions','revoke.ownsession','revoke.usersession','revoke.deviceauthorization')
             then a.metadata->>'revoked'
           else null end as affected_count,
      null::text as provider, null::text as model, null::integer as input_tokens,
      null::integer as output_tokens, null::integer as elapsed_ms
    from audit_log a where a.actor_id=${ownerId}
    union all
    select 'ai:' || s.call_id, 'ai', 'ai', 'ai', null::text,
      case when ${inList(aiOperation, aiActivityActions)} then s.operation else 'ai.other' end,
      s.created_at,
      case when f.event is null then 'pending'
           when f.outcome in ('success','error','canceled','timeout','rate_limited') then f.outcome else 'recorded' end,
      null, null, null,
      s.provider, s.model, f.input_tokens, f.output_tokens, f.elapsed_ms
    from ai_usage_event s
    left join ai_usage_event f on f.call_id=s.call_id and f.owner_id=s.owner_id and f.event='finished'
    where s.owner_id=${ownerId} and s.event='started'`;
}

function conditions(
  filter: FeedStatsFilter & { from?: string | undefined; to?: string | undefined },
  category = true,
) {
  const checks: SQL[] = [];
  if (category && filter.category) checks.push(sql`category = ${filter.category}`);
  if (filter.actionId) checks.push(sql`action_id = ${filter.actionId}`);
  if (filter.outcome) checks.push(sql`outcome = ${filter.outcome}`);
  if (filter.from) checks.push(sql`occurred_at >= ${filter.from}::timestamptz`);
  if (filter.to) checks.push(sql`occurred_at <= ${filter.to}::timestamptz`);
  return checks.length ? sql`where ${sql.join(checks, sql` and `)}` : sql``;
}

function integer(value: unknown) {
  if (
    value === null ||
    value === undefined ||
    (typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value)))
  )
    return null;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}
const preferenceValues = new Set([
  "theme",
  "density",
  "sidebar",
  "zoom",
  "language",
  "region",
  "currency",
  "datetime",
  "number-format",
]);
function safeModel(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^[\w./:-]{1,100}$/.test(value) ||
    /(?:^|[/:])(?:sk-|gh[pousr]_|github_pat_|AIza|AKIA|http:|https:)/i.test(value) ||
    /[A-Za-z0-9_]{40,}/.test(value)
  )
    return null;
  return value;
}
type FeedRow = Record<
  | "id"
  | "source"
  | "category"
  | "actor"
  | "tool"
  | "action_id"
  | "occurred_at"
  | "outcome"
  | "resource"
  | "preference"
  | "affected_count"
  | "provider"
  | "model"
  | "input_tokens"
  | "output_tokens"
  | "elapsed_ms",
  unknown
>;
function project(row: FeedRow) {
  return feedItem.parse({
    id: row.id,
    source: row.source,
    category: row.category,
    actor: row.actor,
    tool:
      typeof row.tool === "string" &&
      /^[a-zA-Z][a-zA-Z0-9]*(?:\/[a-zA-Z][a-zA-Z0-9]*){1,4}$/.test(row.tool) &&
      row.tool.length <= 120
        ? row.tool
        : null,
    actionId: row.action_id,
    occurredAt: new Date(String(row.occurred_at)).toISOString(),
    outcome: feedOutcome.safeParse(row.outcome).success ? row.outcome : "recorded",
    resource:
      typeof row.resource === "string" && safeResources.includes(row.resource)
        ? row.resource
        : null,
    preference:
      typeof row.preference === "string" && preferenceValues.has(row.preference)
        ? row.preference
        : null,
    affectedCount: integer(row.affected_count),
    provider: ["ollama", "gateway", "google"].includes(String(row.provider)) ? row.provider : null,
    model: safeModel(row.model),
    inputTokens: integer(row.input_tokens),
    outputTokens: integer(row.output_tokens),
    elapsedMs: integer(row.elapsed_ms),
  });
}
const countsFrom = (rows: unknown) => {
  const counts = Object.fromEntries(feedCategoryIds.map((id) => [id, 0]));
  if (Array.isArray(rows))
    for (const row of rows) {
      if (row && feedCategoryIds.includes(row.category))
        counts[row.category] = integer(row.count) ?? 0;
    }
  return feedCounts.parse(counts);
};
/** One SQL statement gives coherent page, total and facet counts in one snapshot. */
export async function listFeed(db: Db, ownerId: string, filter: FeedListFilter) {
  const result = await db.execute(sql`
    with feed as (${source(ownerId)}),
    matched as (select * from feed ${conditions(filter)}),
    facets as (select category,count(*) as count from feed ${conditions(filter, false)} group by category),
    page as (select * from matched order by occurred_at desc,id asc limit ${filter.limit} offset ${filter.offset})
    select (select count(*)::text from matched) as total,
      coalesce((select json_agg(page order by occurred_at desc,id asc) from page),'[]'::json) as items,
      coalesce((select json_agg(facets) from facets),'[]'::json) as counts`);
  const row = result.rows[0] as { items: unknown; total: unknown; counts: unknown } | undefined;
  return feedListData.parse({
    items: Array.isArray(row?.items) ? row.items.map(project) : [],
    total: integer(row?.total) ?? 0,
    limit: filter.limit,
    offset: filter.offset,
    counts: countsFrom(row?.counts),
  });
}
export async function getFeedItem(db: Db, ownerId: string, id: string) {
  const result = await db.execute(
    sql`select * from (${source(ownerId)}) feed where id=${id} limit 1`,
  );
  const row = result.rows[0] as FeedRow | undefined;
  return row ? project(row) : undefined;
}
/** Rolling 365 UTC days including today. Missing days are zero activity, not synthetic events. */
export async function statsFeed(
  db: Db,
  ownerId: string,
  filter: FeedStatsFilter,
  now = new Date(),
) {
  const to = new Date(now);
  to.setUTCHours(0, 0, 0, 0);
  to.setUTCDate(to.getUTCDate() + 1);
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 365);
  const result = await db.execute(sql`
    with feed as (${source(ownerId)}),
    matched as (select * from feed ${conditions(filter)})
    select to_char(date_trunc('day',occurred_at at time zone 'UTC'),'YYYY-MM-DD') as day,count(*)::text as count from matched
    where occurred_at >= ${from.toISOString()}::timestamptz and occurred_at < ${to.toISOString()}::timestamptz
    group by 1 order by 1`);
  const actual = new Map(
    (result.rows as { day: unknown; count: unknown }[]).map((row) => [
      String(row.day),
      integer(row.count) ?? 0,
    ]),
  );
  const series = Array.from({ length: 365 }, (_, index) => {
    const day = new Date(from);
    day.setUTCDate(day.getUTCDate() + index);
    return {
      key: day.toISOString(),
      count: actual.get(day.toISOString().slice(0, 10)) ?? 0,
      bytes: "0" as const,
    };
  });
  return feedStatsData.parse({
    domain: "activities",
    from: from.toISOString(),
    to: to.toISOString(),
    bucket: "day",
    totalCount: series.reduce((sum, row) => sum + row.count, 0),
    totalBytes: "0",
    series,
    breakdown: [],
  });
}
