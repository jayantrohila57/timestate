import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { suspend, unsuspend } from "../client-contracts.js";
export const useSuspendMutation = (scope: QueryScope) =>
  useKitMutation(scope, suspend, ["user", "role", "session", "audit", "stats"]);
export const useUnsuspendMutation = (scope: QueryScope) =>
  useKitMutation(scope, unsuspend, ["user", "role", "session", "audit", "stats"]);
