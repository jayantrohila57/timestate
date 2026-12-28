import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { SessionsFilter } from "../schema/session.schema.js";

import {
  adminAuthorized,
  adminMutation,
  managementRepository as repo,
} from "@timestate/feature-auth/management";
import { forbiddenResponse } from "@timestate/feature-permissions";
import { failed, success } from "@timestate/packages-errors";

import { sessionRepository } from "../repositories/session.repository.js";

const missing = () => failed("User not found", { code: "NOT_FOUND" });
const blocked = (reason: string) => failed(reason, { code: "VALIDATION_FAILED" });
const self = (ctx: TimestateRpcContext, id: string) => ctx.user?.id === id;
export const sessionService = {
  async listSessions(ctx: TimestateRpcContext, id: string, filter: SessionsFilter) {
    if (!(await adminAuthorized(ctx, "list.usersessions"))) return forbiddenResponse(ctx);
    if (!(await repo.find(ctx.database.db, id))) return missing();
    return success(await sessionRepository.listSessions(ctx.database.db, id, filter));
  },
  async revokeSession(ctx: TimestateRpcContext, id: string, sessionId: string) {
    return adminMutation(ctx, "revoke.usersession", id, async (tx) => {
      if (self(ctx, id))
        return { response: blocked("Use personal sign-out to revoke your own session") };
      const revoked = await repo.revokeSessions(tx, id, sessionId);
      if (!revoked) return { response: failed("Session not found", { code: "NOT_FOUND" }) };
      return {
        response: success({ userId: id, revoked }),
        event: "user.sessionsrevoked",
        revoked,
      };
    });
  },
  async revokeSessions(ctx: TimestateRpcContext, id: string) {
    return adminMutation(ctx, "revoke.usersessions", id, async (tx) => {
      if (self(ctx, id))
        return { response: blocked("Administrators cannot revoke all their own sessions") };
      const revoked = await repo.revokeSessions(tx, id);
      return {
        response: success({ userId: id, revoked }),
        ...(revoked ? { event: "user.sessionsrevoked" as const } : {}),
        revoked,
      };
    });
  },
};
