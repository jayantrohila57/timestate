import { defineProcedure } from "@timestate/feature-query-kit";
import {
  countData,
  notificationInputs,
  notificationList,
  notificationRecord,
} from "./schema/notifications.schema.js";
export const list = defineProcedure(
  "notifications",
  "notifications/list",
  notificationInputs.list,
  notificationList,
);
export const unreadCount = defineProcedure(
  "notifications",
  "notifications/unreadCount",
  notificationInputs.unreadCount,
  countData,
);
export const markRead = defineProcedure(
  "notifications",
  "notifications/markRead",
  notificationInputs.markRead,
  notificationRecord,
);
export const markAllRead = defineProcedure(
  "notifications",
  "notifications/markAllRead",
  notificationInputs.markAllRead,
  countData,
);
