import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type {
  NotificationFilter,
  NotificationPreferences,
} from "../schema/notifications.schema.js";

import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

import { notificationsRepository as repo } from "../repositories/notifications.repository.js";

async function audit(
  ctx: TimestateRpcContext,
  id: string | undefined,
  actionId: string,
  metadata: Record<string, unknown>,
) {
  if (!ctx.user) return;
  try {
    await ctx.auditRecorder.record({
      actionId,
      actorId: ctx.user.id,
      targetType: "notification",
      ...(id ? { targetId: id } : {}),
      executionId: ctx.requestId,
      metadata,
    });
  } catch (err) {
    ctx.logger.warn({ err, actionId }, "notification audit failed");
  }
}
export const notificationsService = {
  async preferences(ctx: TimestateRpcContext) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "get.notificationpreference")))
      return forbiddenResponse(ctx);
    return success(
      await repo.preferences(ctx.database.db, ctx.user.id),
      "Notification preferences retrieved",
    );
  },
  async updatePreferences(ctx: TimestateRpcContext, preferences: NotificationPreferences) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "update.notificationpreference")))
      return forbiddenResponse(ctx);
    const data = await repo.updatePreferences(ctx.database.db, ctx.user.id, preferences);
    await audit(ctx, undefined, "update.notificationpreference", { outcome: "success", ...data });
    return success(data, "Notification preferences updated");
  },
  async list(ctx: TimestateRpcContext, filter: NotificationFilter) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "list.notification")))
      return forbiddenResponse(ctx);
    return success(await repo.list(ctx.database.db, ctx.user.id, filter));
  },
  async count(ctx: TimestateRpcContext) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "count.notification")))
      return forbiddenResponse(ctx);
    return success({ count: await repo.unreadCount(ctx.database.db, ctx.user.id) });
  },
  async markRead(ctx: TimestateRpcContext, id: string) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "read.notification")))
      return forbiddenResponse(ctx);
    const record = await repo.markRead(ctx.database.db, ctx.user.id, id);
    await audit(ctx, id, "read.notification", {
      outcome: record ? "success" : "failed",
      readAt: record?.readAt ?? null,
    });
    return record ? success(record) : failed("Notification not found", { code: "NOT_FOUND" });
  },
  async markUnread(ctx: TimestateRpcContext, id: string) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "unread.notification")))
      return forbiddenResponse(ctx);
    const record = await repo.markUnread(ctx.database.db, ctx.user.id, id);
    await audit(ctx, id, "unread.notification", {
      outcome: record ? "success" : "failed",
      readAt: record?.readAt ?? null,
    });
    return record
      ? success(record, "Notification marked unread")
      : failed("Notification not found", { code: "NOT_FOUND" });
  },
  async markAllRead(ctx: TimestateRpcContext) {
    if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, "readall.notification")))
      return forbiddenResponse(ctx);
    const count = await repo.markAllRead(ctx.database.db, ctx.user.id);
    await audit(ctx, undefined, "readall.notification", { outcome: "success", count });
    return success({ count });
  },
};
