import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  countData,
  defaultNotificationPreferences,
  notificationFilter,
  notificationInputs,
  notificationList,
  notificationPreferences,
} from "../schema/notifications.schema.js";
import { notificationsService } from "../services/notifications.service.js";
import { docs, sample } from "./notifications.route-support.js";

export function notificationsQueryProcedures() {
  return {
    preferences: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/notifications/preferences",
          "Notifications",
          docs("preferences", defaultNotificationPreferences),
        ),
      )
      .input(notificationInputs.preferences.clientSchema)
      .output(timestateResponseSchema(notificationPreferences))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.preferences" },
          notificationInputs.preferences,
          input,
          () => {
            context.resHeaders?.set("cache-control", "no-store");
            return notificationsService.preferences(context);
          },
        ),
      ),
    list: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/notifications",
          "Notifications",
          docs("list", { items: [sample], total: 1, limit: 25, offset: 0 }),
        ),
      )
      .input(notificationInputs.list.clientSchema)
      .output(timestateResponseSchema(notificationList))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.list" },
          notificationInputs.list,
          input,
          (req) => {
            context.resHeaders?.set("cache-control", "no-store");
            return notificationsService.list(context, notificationFilter.parse(req.query));
          },
        ),
      ),
    unreadCount: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/notifications/unread-count",
          "Notifications",
          docs("unreadCount", { count: 1 }),
        ),
      )
      .input(notificationInputs.unreadCount.clientSchema)
      .output(timestateResponseSchema(countData))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.unreadCount" },
          notificationInputs.unreadCount,
          input,
          () => {
            context.resHeaders?.set("cache-control", "no-store");
            return notificationsService.count(context);
          },
        ),
      ),
  };
}
