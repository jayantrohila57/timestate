import { useQuery } from "@tanstack/react-query";

import { auditStats } from "./audit.stats.contract.js";

export { auditStats };
export const auditStatsQueryOptions = auditStats.query;
export const callAuditStats = auditStats.callEnvelope;
export const useAuditStats = (...args: Parameters<typeof auditStats.query>) =>
  useQuery(auditStats.query(...args));

export {
  auditStatsQueryOptions as auditsQueryOptions,
  callAuditStats as callStatsAudits,
  useAuditStats as useStatsAudits,
};
