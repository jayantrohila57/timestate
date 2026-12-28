import { useQuery } from "@tanstack/react-query";

import { activityStats } from "./activity.stats.contract.js";

export { activityStats };
export const activityStatsQueryOptions = activityStats.query;
export const callActivityStats = activityStats.callEnvelope;
export const useActivityStats = (...args: Parameters<typeof activityStats.query>) =>
  useQuery(activityStats.query(...args));

export {
  activityStatsQueryOptions as activitiesQueryOptions,
  callActivityStats as callStatsActivities,
  useActivityStats as useStatsActivities,
};
