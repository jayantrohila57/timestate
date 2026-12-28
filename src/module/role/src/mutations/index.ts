import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { rolesSet } from "../client-contracts.js";
export const useRolesSetMutation = (scope: QueryScope) =>
  useKitMutation(scope, rolesSet, ["role", "user", "session", "audit", "stats"]);
