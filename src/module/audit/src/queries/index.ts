import { useQuery } from "@tanstack/react-query";

import { auditGet, auditList } from "./contracts.js";

export const auditListQueryOptions = auditList.query;

export const auditGetQueryOptions = auditGet.query;

export * from "./contracts.js";

export const callAuditList = auditList.callEnvelope;
export const useAuditList = (...args: Parameters<typeof auditList.query>) =>
  useQuery(auditList.query(...args));

export const callAuditGet = auditGet.callEnvelope;
export const useAuditGet = (...args: Parameters<typeof auditGet.query>) =>
  useQuery(auditGet.query(...args));

export * from "./audit.stats.query.js";
