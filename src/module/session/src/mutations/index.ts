import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { sessionRevoke, sessionsRevoke } from "./contracts.js";

export const useSessionRevokeMutation = (scope: QueryScope) =>
  useKitMutation(scope, sessionRevoke, ["session", "user", "audit", "stats"]);
export const useSessionsRevokeMutation = (scope: QueryScope) =>
  useKitMutation(scope, sessionsRevoke, ["session", "user", "audit", "stats"]);

export * from "./contracts.js";

export const callSessionRevoke = sessionRevoke.callEnvelope;
export const useSessionRevoke = useSessionRevokeMutation;

export const callSessionRevokeAll = sessionsRevoke.callEnvelope;
export const useSessionRevokeAll = useSessionsRevokeMutation;
