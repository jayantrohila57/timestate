import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { rolesSet } from "./contracts.js";

export const useRolesSetMutation = (scope: QueryScope) =>
  useKitMutation(scope, rolesSet, ["role", "user", "session", "audit", "stats"]);

export * from "./contracts.js";

export const callRoleSet = rolesSet.callEnvelope;
export const useRoleSet = useRolesSetMutation;
