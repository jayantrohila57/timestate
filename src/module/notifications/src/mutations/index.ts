import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { markAllRead, markRead } from "../client-contracts.js";
export const useMarkReadMutation = (scope: QueryScope) =>
  useKitMutation(scope, markRead, ["notifications", "activity", "stats"]);
export const useMarkAllReadMutation = (scope: QueryScope) =>
  useKitMutation(scope, markAllRead, ["notifications", "activity", "stats"]);
