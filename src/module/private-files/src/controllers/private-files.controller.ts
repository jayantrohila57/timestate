import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";

import { forbiddenResponse } from "@timestate/feature-permissions";

export async function privateFilesAction<T>(
  ctx: TimestateRpcContext,
  actionId: string,
  targetId: string | undefined,
  execute: () => Promise<TimestateResponse<T>>,
  eventId?: string,
): Promise<TimestateResponse<T>> {
  const targetType = actionId.split(".")[1] ?? "file";
  const allowed = ctx.permissionPolicy.can(ctx.user, actionId);
  const response = allowed ? await execute() : forbiddenResponse(ctx);
  const resultId =
    response.data &&
    typeof response.data === "object" &&
    "id" in response.data &&
    typeof response.data.id === "string"
      ? response.data.id
      : targetId;
  if (ctx.actionRegistry.require(actionId).audit && ctx.user) {
    try {
      await ctx.auditRecorder.record({
        actionId,
        actorId: ctx.user.id,
        executionId: ctx.requestId,
        targetType,
        ...(resultId === undefined ? {} : { targetId: resultId }),
        metadata: {
          outcome: response.status,
          ...(response.error ? { code: response.error.code } : {}),
        },
      });
    } catch (err) {
      ctx.logger.warn({ actionId, err }, "Private files audit failed");
    }
  }
  if (eventId && response.status === "success" && ctx.user && resultId) {
    try {
      ctx.eventBus.publish(
        eventId,
        { targetId: resultId },
        { actionId, actorId: ctx.user.id, executionId: ctx.requestId },
      );
    } catch {
      ctx.logger.warn(
        { actionId, eventId, requestId: ctx.requestId },
        "Private document event publish failed",
      );
    }
  }
  return response;
}
