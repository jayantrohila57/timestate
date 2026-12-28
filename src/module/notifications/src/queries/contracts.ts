import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { countData, notificationInputs, notificationList } from "../schema/notifications.schema.js";

export const list = defineQueryProcedure(
  "notifications",
  "notifications/list",
  notificationInputs.list,
  notificationList,
);

export const unreadCount = defineQueryProcedure(
  "notifications",
  "notifications/unreadCount",
  notificationInputs.unreadCount,
  countData,
);
