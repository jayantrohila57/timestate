import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { sessionRevoke, sessionsRevoke } from "../client-contracts.js";
export const useSessionRevokeMutation = (scope: QueryScope) =>
  useKitMutation(scope, sessionRevoke, ["session", "user", "audit", "stats"]);
export const useSessionsRevokeMutation = (scope: QueryScope) =>
  useKitMutation(scope, sessionsRevoke, ["session", "user", "audit", "stats"]);
