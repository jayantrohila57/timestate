import { useQuery } from "@tanstack/react-query";

import { list, preferences, unreadCount } from "./contracts.js";

export const listQueryOptions = list.query;

export const unreadCountQueryOptions = unreadCount.query;

export * from "./contracts.js";
export * from "./stream.js";

export const callNotificationList = list.callEnvelope;
export const useNotificationList = (...args: Parameters<typeof list.query>) =>
  useQuery(list.query(...args));

export const callNotificationUnreadCount = unreadCount.callEnvelope;
export const useNotificationUnreadCount = (...args: Parameters<typeof unreadCount.query>) =>
  useQuery(unreadCount.query(...args));

export * from "./notifications.stats.query.js";

export const useNotificationPreferences = (...args: Parameters<typeof preferences.query>) =>
  useQuery(preferences.query(...args));
