import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

import { activityGroups } from "./activity.groups.js";

export const feedCategory = z.enum(["resource", "account", "ai", "mcp", "other"]);
export const feedOutcome = z.enum([
  "success",
  "failed",
  "error",
  "recorded",
  "pending",
  "canceled",
  "timeout",
  "rate_limited",
]);
export type FeedCategory = z.infer<typeof feedCategory>;
export type FeedOutcome = z.infer<typeof feedOutcome>;
export const feedCategoryIds = feedCategory.options;
export const aiActivityActions = [
  "document.classification",
  "document.summary",
  "document.extraction",
  "document.ocr",
  "embedding.index",
  "embedding.search",
  "assistant.chat",
  "ai.other",
] as const;
const keys = (id: string) =>
  Object.keys(activityGroups.find((group) => group.id === id)?.actions ?? {});
const mcp = ["authorize.deviceauthorization", "revoke.deviceauthorization", "invoke.mcp"] as const;
const ai = ["update.aipreference"] as const;
const extraAccount = [
  "revoke.usersession",
  "revoke.usersessions",
  "set.userroles",
  "suspend.user",
  "unsuspend.user",
] as const;
export const feedAuditActions = {
  resource: keys("workspace").filter((id) => id !== "download.file"),
  account: [
    ...keys("account"),
    ...keys("security"),
    ...keys("preferences"),
    ...keys("notifications"),
    ...extraAccount,
  ].filter((id) => ![...mcp, ...ai].some((excluded) => excluded === id)),
  ai: [...ai],
  mcp: [...mcp],
} as const;
export function feedActionIds(category?: FeedCategory): readonly string[] {
  const all = {
    ...feedAuditActions,
    ai: [...feedAuditActions.ai, ...aiActivityActions],
    other: ["other.activity"],
  };
  return category ? all[category] : Object.values(all).flat();
}
const facetShape = {
  category: feedCategory.optional(),
  actionId: z.string().max(100).optional(),
  outcome: feedOutcome.optional(),
};
const dateShape = {
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
};
export const feedListFilter = z
  .strictObject({
    ...facetShape,
    ...dateShape,
    limit: z.coerce.number().int().min(1).max(100).default(25),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .refine((value) => !(value.from && value.to) || value.from <= value.to, "Invalid time range");
export const feedStatsFilter = z.strictObject(facetShape);
export const feedDetailParams = z.strictObject({ id: z.string().min(1).max(256) });
export const feedItem = z.object({
  id: z.string(),
  source: z.enum(["audit", "ai"]),
  category: feedCategory,
  actor: z.enum(["owner", "ai", "mcp"]),
  tool: z.string().max(120).nullable().optional(),
  actionId: z.string(),
  occurredAt: z.iso.datetime(),
  outcome: feedOutcome,
  resource: z.string().nullable(),
  preference: z
    .enum([
      "theme",
      "density",
      "sidebar",
      "zoom",
      "language",
      "region",
      "currency",
      "datetime",
      "number-format",
    ])
    .nullable(),
  affectedCount: z.number().int().nonnegative().nullable(),
  provider: z.enum(["ollama", "gateway", "google"]).nullable(),
  model: z.string().max(100).nullable(),
  inputTokens: z.number().int().nonnegative().nullable(),
  outputTokens: z.number().int().nonnegative().nullable(),
  elapsedMs: z.number().int().nonnegative().nullable(),
});
export const feedCounts = z.object({
  resource: z.number().int().nonnegative(),
  account: z.number().int().nonnegative(),
  ai: z.number().int().nonnegative(),
  mcp: z.number().int().nonnegative(),
  other: z.number().int().nonnegative(),
});
export const feedListData = z.object({
  items: z.array(feedItem),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
  counts: feedCounts,
});
export const feedStatsData = z.object({
  domain: z.literal("activities"),
  from: z.iso.datetime(),
  to: z.iso.datetime(),
  bucket: z.literal("day"),
  totalCount: z.number().int().nonnegative(),
  totalBytes: z.literal("0"),
  series: z.array(
    z.object({
      key: z.iso.datetime(),
      count: z.number().int().nonnegative(),
      bytes: z.literal("0"),
    }),
  ),
  breakdown: z.array(
    z.object({ key: z.string(), count: z.number().int().nonnegative(), bytes: z.literal("0") }),
  ),
});
export type FeedListFilter = z.infer<typeof feedListFilter>;
export type FeedStatsFilter = z.infer<typeof feedStatsFilter>;
export type FeedItem = z.infer<typeof feedItem>;
export const feedInputs = {
  list: rpcProcedureInput({ body: z.strictObject({}), query: feedListFilter }),
  stats: rpcProcedureInput({ body: z.strictObject({}), query: feedStatsFilter }),
  get: rpcProcedureInput({ body: z.strictObject({}), params: feedDetailParams }),
};
