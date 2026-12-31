import { useQuery } from "@tanstack/react-query";

import { defineQueryProcedure } from "@timestate/feature-query-kit";

import {
  feedInputs,
  feedItem,
  feedListData,
  feedStatsData,
} from "../schema/activity.feed.schema.js";

export const activityFeedList = defineQueryProcedure(
  "activity",
  "activity/feedList",
  feedInputs.list,
  feedListData,
);
export const activityFeedGet = defineQueryProcedure(
  "activity",
  "activity/feedGet",
  feedInputs.get,
  feedItem,
);
export const activityFeedStats = defineQueryProcedure(
  "stats",
  "activity/feedStats",
  feedInputs.stats,
  feedStatsData,
);
export const useActivityFeedList = (...args: Parameters<typeof activityFeedList.query>) =>
  useQuery(activityFeedList.query(...args));
export const useActivityFeedGet = (...args: Parameters<typeof activityFeedGet.query>) =>
  useQuery(activityFeedGet.query(...args));
export const useActivityFeedStats = (...args: Parameters<typeof activityFeedStats.query>) =>
  useQuery(activityFeedStats.query(...args));
