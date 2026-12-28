import { useQuery } from "@tanstack/react-query";

import { notificationsStats } from "./notifications.stats.contract.js";

export { notificationsStats };
export const notificationsStatsQueryOptions = notificationsStats.query;
export const callNotificationStats = notificationsStats.callEnvelope;
export const useNotificationStats = (...args: Parameters<typeof notificationsStats.query>) =>
  useQuery(notificationsStats.query(...args));

export {
  callNotificationStats as callStatsNotifications,
  notificationsStatsQueryOptions as notificationsQueryOptions,
  useNotificationStats as useStatsNotifications,
};
