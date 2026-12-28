import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { AdminUserRecord } from "./management.schemas.js";

import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, type TimestateResponse } from "@timestate/packages-errors";

import {
  type AdminExecutor,
  managementRepository as repo,
  snapshot,
} from "./management.repository.js";

type MutationResult<T> = { response: TimestateResponse<T>; event?: string; revoked?: number };
export async function adminAuthorized(ctx: TimestateRpcContext, actionId: string) {
  return (
    ctx.user !== null &&
    ctx.permissionPolicy.can(ctx.user, actionId) &&
    (await repo.actor(ctx.database.db, ctx.user.id))
  );
}
async function recordDenied(ctx: TimestateRpcContext, actionId: string, targetId: string) {
  if (!ctx.user) return;
  try {
    await ctx.auditRecorder.record({
      actionId,
      actorId: ctx.user.id,
      executionId: ctx.requestId,
      targetType: "user",
      targetId,
      metadata: { outcome: "failed", code: "FORBIDDEN" },
    });
  } catch {
    ctx.logger.warn(
      { actionId, targetId, requestId: ctx.requestId },
      "admin denied audit unavailable",
    );
  }
}
export async function adminMutation<T>(
  ctx: TimestateRpcContext,
  actionId: string,
  targetId: string,
  execute: (tx: AdminExecutor, before: AdminUserRecord) => Promise<MutationResult<T>>,
): Promise<TimestateResponse<T>> {
  if (!(ctx.user && ctx.permissionPolicy.can(ctx.user, actionId))) {
    await recordDenied(ctx, actionId, targetId);
    return forbiddenResponse(ctx);
  }
  if (!ctx.actionRegistry.require(actionId).audit)
    throw new Error("Admin mutation is not auditable");
  const actorId = ctx.user.id;
  try {
    const result = await repo.transaction(ctx.database, async (tx) => {
      const actorStillAdmin = await repo.actor(tx, actorId);
      if (!actorStillAdmin) {
        const response = forbiddenResponse(ctx);
        await repo.audit(tx, {
          actionId,
          actorId,
          executionId: ctx.requestId,
          targetId,
          outcome: "failed",
          code: "FORBIDDEN",
        });
        return { response } as MutationResult<T>;
      }
      const before = await repo.find(tx, targetId);
      if (!before) {
        const response = failed("User not found", { code: "NOT_FOUND" });
        await repo.audit(tx, {
          actionId,
          actorId,
          executionId: ctx.requestId,
          targetId,
          outcome: "failed",
          code: "NOT_FOUND",
        });
        return { response } as MutationResult<T>;
      }
      const result = await execute(tx, before);
      const after = await repo.find(tx, targetId);
      await repo.audit(tx, {
        actionId,
        actorId,
        executionId: ctx.requestId,
        targetId,
        outcome: result.response.status,
        ...(result.response.error ? { code: result.response.error.code } : {}),
        before: snapshot(before),
        ...(after ? { after: snapshot(after) } : {}),
        ...(result.revoked === undefined ? {} : { revoked: result.revoked }),
      });
      return result;
    });
    if (result.response.status === "success" && result.event) {
      try {
        ctx.eventBus.publish(
          result.event,
          { userId: targetId },
          { actionId, actorId, executionId: ctx.requestId },
        );
      } catch {
        ctx.logger.warn(
          { actionId, targetId, requestId: ctx.requestId, eventId: result.event },
          "admin event publish failed",
        );
      }
    }
    return result.response;
  } catch (error) {
    ctx.logger.error(
      {
        actionId,
        targetId,
        requestId: ctx.requestId,
        errorName: error instanceof Error ? error.name : "Unknown",
      },
      "admin transaction failed",
    );
    try {
      await ctx.auditRecorder.record({
        actionId,
        actorId,
        executionId: ctx.requestId,
        targetType: "user",
        targetId,
        metadata: { outcome: "error", code: "UNEXPECTED" },
      });
    } catch {
      ctx.logger.warn(
        { actionId, targetId, requestId: ctx.requestId },
        "admin error audit unavailable",
      );
    }
    return {
      status: "error",
      message: "Administrative operation failed safely",
      data: null,
      error: { code: "UNEXPECTED" },
    };
  }
}
