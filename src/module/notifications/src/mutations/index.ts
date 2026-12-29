import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";

import { markAllRead, markRead, markUnread, updatePreferences } from "./contracts.js";

export const useMarkReadMutation = (scope: QueryScope) =>
  useKitMutation(scope, markRead, ["notifications", "activity", "stats"]);
export const useMarkAllReadMutation = (scope: QueryScope) =>
  useKitMutation(scope, markAllRead, ["notifications", "activity", "stats"]);

export * from "./contracts.js";

export const callNotificationMarkRead = markRead.callEnvelope;
export const useNotificationMarkRead = useMarkReadMutation;

export const callNotificationMarkAllRead = markAllRead.callEnvelope;
export const useNotificationMarkAllRead = useMarkAllReadMutation;

export const useNotificationMarkUnread = (scope: QueryScope) =>
  useKitMutation(scope, markUnread, ["notifications", "activity", "stats"]);
export const callNotificationMarkUnread = markUnread.callEnvelope;

export const useUpdateNotificationPreferences = (scope: QueryScope) =>
  useKitMutation(scope, updatePreferences, ["notifications", "activity"]);
