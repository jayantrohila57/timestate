import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, rpcBase, runEnvelope } from "@timestate/packages-rpc";
import {
  countData,
  notificationFilter,
  notificationInputs,
  notificationList,
  notificationParams,
  notificationRecord,
} from "../schema/notifications.schema.js";
import { notificationsService } from "../services/notifications.service.js";

const sample = {
  id: "00000000-0000-4000-8000-000000000001",
  kind: "upload.initiated",
  message: "Upload initiated",
  targetId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  readAt: null,
};
function docs(summary: string, data: unknown) {
  return {
    summary,
    description: "Owner-scoped authenticated inbox",
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      forbidden: { summary: "Forbidden", value: failed("Forbidden", { code: "FORBIDDEN" }) },
      notFound: {
        summary: "Not found",
        value: failed("Notification not found", { code: "NOT_FOUND" }),
      },
    },
  };
}
export function createNotificationsRouter() {
  return rpcBase.router({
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
          (req) => notificationsService.list(context, notificationFilter.parse(req.query)),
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
          () => notificationsService.count(context),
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
  });
}
