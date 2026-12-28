import type { TimestateRpcContext } from "@timestate/packages/rpc";
import type { InvokeBody, InvokeData } from "./invoke.schema.js";

import { forbiddenResponse } from "@timestate/feature/permissions";
import { success, type TimestateResponse } from "@timestate/packages/errors";

export async function invokeFixtureAction(
  context: TimestateRpcContext,
  body: InvokeBody,
): Promise<TimestateResponse<InvokeData>> {
  const { actionId, executionId, targetId, subject } = body;

  if (!context.permissionPolicy.can(subject, actionId)) {
    return forbiddenResponse(context);
  }

  const audited = await context.auditRecorder.record({
    actionId,
    actorId: subject.id,
    executionId,
    targetType: "folder",
    targetId,
  });

  return success({
    actionId,
    executionId,
    targetId,
    audited,
  });
}
