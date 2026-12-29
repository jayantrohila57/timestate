import { defineMutationProcedure } from "@timestate/feature-query-kit";

import {
  countData,
  notificationInputs,
  notificationRecord,
} from "../schema/notifications.schema.js";

export const markRead = defineMutationProcedure(
  "notifications",
  "notifications/markRead",
  notificationInputs.markRead,
  notificationRecord,
);

export const markAllRead = defineMutationProcedure(
  "notifications",
  "notifications/markAllRead",
  notificationInputs.markAllRead,
  countData,
);

export const markUnread = defineMutationProcedure(
  "notifications",
  "notifications/markUnread",
  notificationInputs.markUnread,
  notificationRecord,
);
