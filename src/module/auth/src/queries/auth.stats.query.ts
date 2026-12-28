import { useQuery } from "@tanstack/react-query";

import { authStats } from "./auth.stats.contract.js";

export { authStats };
export const authStatsQueryOptions = authStats.query;
export const callAuthStats = authStats.callEnvelope;
export const useAuthStats = (...args: Parameters<typeof authStats.query>) =>
  useQuery(authStats.query(...args));

export {
  authStatsQueryOptions as authQueryOptions,
  callAuthStats as callStatsAuth,
  useAuthStats as useStatsAuth,
};
