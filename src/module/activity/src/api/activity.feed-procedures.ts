import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { getFeedItem, listFeed, statsFeed } from "../repositories/activity.feed.repository.js";
import {
  feedDetailParams,
  feedInputs,
  feedItem,
  feedListData,
  feedListFilter,
  feedStatsData,
  feedStatsFilter,
} from "../schema/activity.feed.schema.js";
import { docs } from "./activity.route-support.js";

const sample = {
  id: "audit:example",
  source: "audit",
  category: "resource",
  actor: "owner",
  actionId: "create.folder",
  occurredAt: "2026-01-01T00:00:00.000Z",
  outcome: "success",
  resource: "folder",
  preference: null,
  affectedCount: null,
  provider: null,
  model: null,
  inputTokens: null,
  outputTokens: null,
  elapsedMs: null,
} as const;
const counts = { resource: 1, account: 0, ai: 0, mcp: 0, other: 0 };

export function activityFeedProcedures() {
  return {
    feedList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/activities/feed",
          "Activity",
          docs("Categorized owner activity", {
            items: [sample],
            total: 1,
            limit: 25,
            offset: 0,
            counts,
          }),
        ),
      )
      .input(feedInputs.list.clientSchema)
      .output(timestateResponseSchema(feedListData))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.feedList" },
          feedInputs.list,
          input,
          async (req) => {
            if (!(context.user && context.permissionPolicy.can(context.user, "list.activity")))
              return forbiddenResponse(context);
            return success(
              await listFeed(context.database.db, context.user.id, feedListFilter.parse(req.query)),
            );
          },
        ),
      ),
    feedGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/activities/feed/{id}",
          "Activity",
          docs("Safe owner activity detail", sample),
        ),
      )
      .input(feedInputs.get.clientSchema)
      .output(timestateResponseSchema(feedItem))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.feedGet" },
          feedInputs.get,
          input,
          async (req) => {
            if (!(context.user && context.permissionPolicy.can(context.user, "get.activity")))
              return forbiddenResponse(context);
            const item = await getFeedItem(
              context.database.db,
              context.user.id,
              feedDetailParams.parse(req.params).id,
            );
            return item ? success(item) : failed("Record not found", { code: "NOT_FOUND" });
          },
        ),
      ),
    feedStats: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/activities/feed/stats",
          "Activity",
          docs("Categorized 365-day owner activity", {
            domain: "activities",
            from: "2026-01-01T00:00:00.000Z",
            to: "2027-01-01T00:00:00.000Z",
            bucket: "day",
            totalCount: 1,
            totalBytes: "0",
            series: [{ key: "2026-01-01T00:00:00.000Z", count: 1, bytes: "0" }],
            breakdown: [],
          }),
        ),
      )
      .input(feedInputs.stats.clientSchema)
      .output(timestateResponseSchema(feedStatsData))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.feedStats" },
          feedInputs.stats,
          input,
          async (req) => {
            if (!(context.user && context.permissionPolicy.can(context.user, "stats.activities")))
              return forbiddenResponse(context);
            return success(
              await statsFeed(
                context.database.db,
                context.user.id,
                feedStatsFilter.parse(req.query),
              ),
            );
          },
        ),
      ),
  };
}
