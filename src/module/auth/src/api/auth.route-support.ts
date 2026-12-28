import type { TimestateResponse } from "@timestate/packages-errors";
import type { TimestateRpcContext } from "@timestate/packages-rpc";

export async function trackAuth(
  ctx: TimestateRpcContext,
  actionId: string,
  mutate: () => Promise<TimestateResponse<null>>,
): Promise<TimestateResponse<null>> {
  const response = await mutate();
  try {
    if (ctx.actionRegistry.has(actionId))
      await ctx.auditRecorder.record({
        actionId,
        executionId: ctx.requestId,
        ...(ctx.user ? { actorId: ctx.user.id } : {}),
        targetType: "auth",
        metadata: {
          outcome: response.status,
          ...(response.error ? { code: response.error.code } : {}),
        },
      });
  } catch {
    ctx.logger.warn({ actionId, requestId: ctx.requestId }, "auth audit unavailable");
  }
  return response;
}
