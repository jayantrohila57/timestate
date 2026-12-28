import { useQuery } from "@tanstack/react-query";

import { tagStats } from "./tag.stats.contract.js";

export { tagStats };
export const tagStatsQueryOptions = tagStats.query;
export const callTagStats = tagStats.callEnvelope;
export const useTagStats = (...args: Parameters<typeof tagStats.query>) =>
  useQuery(tagStats.query(...args));

export {
  callTagStats as callStatsTags,
  tagStatsQueryOptions as tagsQueryOptions,
  useTagStats as useStatsTags,
};
