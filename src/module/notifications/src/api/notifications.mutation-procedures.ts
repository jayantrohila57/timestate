import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  countData,
  defaultNotificationPreferences,
  notificationInputs,
  notificationParams,
  notificationPreferences,
  notificationRecord,
} from "../schema/notifications.schema.js";
import { notificationsService } from "../services/notifications.service.js";
import { docs, sample } from "./notifications.route-support.js";

export function notificationsMutationProcedures() {
  return {
    updatePreferences: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/notifications/preferences",
          "Notifications",
          docs("updatePreferences", defaultNotificationPreferences),
        ),
      )
      .input(notificationInputs.updatePreferences.clientSchema)
      .output(timestateResponseSchema(notificationPreferences))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.updatePreferences" },
          notificationInputs.updatePreferences,
          input,
          (req) => {
            context.resHeaders?.set("cache-control", "no-store");
            return notificationsService.updatePreferences(
              context,
              notificationPreferences.parse(req.body),
            );
          },
        ),
      ),
    markRead: authenticatedProcedure
      .meta(
        restRoute("POST", "/notifications/{id}/read", "Notifications", docs("markRead", sample)),
      )
      .input(notificationInputs.markRead.clientSchema)
      .output(timestateResponseSchema(notificationRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.markRead" },
          notificationInputs.markRead,
          input,
          (req) => notificationsService.markRead(context, notificationParams.parse(req.params).id),
        ),
      ),
    markUnread: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/notifications/{id}/unread",
          "Notifications",
          docs("Mark own notification unread", sample),
        ),
      )
      .input(notificationInputs.markUnread.clientSchema)
      .output(timestateResponseSchema(notificationRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.markUnread" },
          notificationInputs.markUnread,
          input,
          (req) =>
            notificationsService.markUnread(context, notificationParams.parse(req.params).id),
        ),
      ),
    markAllRead: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/notifications/read-all",
          "Notifications",
          docs("markAllRead", { count: 1 }),
        ),
      )
      .input(notificationInputs.markAllRead.clientSchema)
      .output(timestateResponseSchema(countData))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "notifications.markAllRead" },
          notificationInputs.markAllRead,
          input,
          () => notificationsService.markAllRead(context),
        ),
      ),
  };
}
