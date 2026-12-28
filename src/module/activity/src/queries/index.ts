import { useQuery } from "@tanstack/react-query";

import { activityGet, activityList } from "./contracts.js";

export const activityListQueryOptions = activityList.query;

export const activityGetQueryOptions = activityGet.query;

export * from "./contracts.js";

export const callActivityList = activityList.callEnvelope;
export const useActivityList = (...args: Parameters<typeof activityList.query>) =>
  useQuery(activityList.query(...args));

export const callActivityGet = activityGet.callEnvelope;
export const useActivityGet = (...args: Parameters<typeof activityGet.query>) =>
  useQuery(activityGet.query(...args));

export * from "./activity.stats.query.js";
