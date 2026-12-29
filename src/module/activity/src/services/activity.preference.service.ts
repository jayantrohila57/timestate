import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { PreferenceChangeCategory } from "../schema/activity.schema.js";

import { and, count, eq, gte, sql } from "drizzle-orm";

import { createAuditRecorder, createDrizzleAuditStore } from "@timestate/feature-audit";
import { forbiddenResponse } from "@timestate/feature-permissions";
import { auditLog } from "@timestate/packages-db";
import { failed, success } from "@timestate/packages-errors";

const actionId = "report.preferencechange";
export async function reportPreferenceChange(
  ctx: TimestateRpcContext,
  category: PreferenceChangeCategory,
) {
  if (!(ctx.user && !ctx.mcpScopes && ctx.permissionPolicy.can(ctx.user, actionId)))
    return forbiddenResponse(ctx);
  const actorId = ctx.user.id;
  if (!ctx.actionRegistry.require(actionId).audit)
    return failed("Activity reporting unavailable", { code: "FORBIDDEN" });
  return ctx.database.db.transaction(async (tx) => {
    // Serializes only reports by this actor; concurrent tabs cannot exceed the bound.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`timestate:preference-report:${actorId}`}, 0))`,
    );
    const [row] = await tx
      .select({ total: count() })
      .from(auditLog)
      .where(
        and(
          eq(auditLog.actorId, actorId),
          eq(auditLog.actionId, actionId),
          gte(auditLog.occurredAt, new Date(Date.now() - 60_000)),
        ),
      );
    if ((row?.total ?? 0) >= 12)
      return failed("Too many preference reports", { code: "RATE_LIMITED" });
    await createAuditRecorder({ store: createDrizzleAuditStore(tx) }).record({
      actionId,
      actorId,
      executionId: ctx.requestId,
      targetType: "browser-preference",
      targetId: category,
      metadata: { source: "browser-reported" },
    });
    return success(null, "Browser preference activity recorded");
  });
}
