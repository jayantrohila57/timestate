import type { TimestateAuth } from "@timestate/feature-auth";
import type { Db } from "@timestate/packages-db";
import type { CreateAuthRpcRouterOptions } from "./auth.service.js";

import { failed, success } from "@timestate/packages-errors";

import {
  type AccountDeletionRepository,
  accountDeletionRepository,
} from "../repositories/auth.deletion.repository.js";
import {
  ACCOUNT_DELETION_CONFIRMATION,
  ACCOUNT_DELETION_FRESH_MS,
} from "../schema/auth.deletion.schema.js";

type RequestContext = {
  db: Db;
  ownerId: string;
  headers: Readonly<Record<string, string>>;
  mcpScopes?: readonly string[] | undefined;
};
const denied = () => failed("Authenticated browser account required", { code: "AUTH_REJECTED" });
const stale = () =>
  failed("Sign in again before requesting account deletion", { code: "AUTH_REJECTED" });

export function createAccountDeletionService(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
  repository: AccountDeletionRepository = accountDeletionRepository,
  clock = () => new Date(),
) {
  const origins = new Set([
    new URL(baseUrl).origin,
    ...(options.clientOrigins ?? []).map((origin) => new URL(origin).origin),
  ]);
  async function session(ctx: RequestContext, mutation: boolean) {
    if (ctx.mcpScopes) return null;
    const headers = new Headers(ctx.headers);
    const origin = headers.get("origin");
    if (
      (mutation && !origin) ||
      (origin !== null && !origins.has(origin)) ||
      !headers.has("cookie")
    )
      return null;
    const current = await auth.api.getSession({
      headers,
      query: { disableCookieCache: true, disableRefresh: true },
    });
    if (
      !current ||
      current.user.id !== ctx.ownerId ||
      current.session.impersonatedBy ||
      current.user.banned ||
      current.session.expiresAt.getTime() <= clock().getTime()
    )
      return null;
    return current;
  }
  function fresh(createdAt: Date, now: Date) {
    const age = now.getTime() - createdAt.getTime();
    return age >= 0 && age <= ACCOUNT_DELETION_FRESH_MS;
  }
  return {
    async overview(ctx: RequestContext) {
      const current = await session(ctx, false);
      if (!current) return denied();
      const snapshot = await repository.overview(ctx.db, ctx.ownerId);
      return success(
        {
          ...snapshot,
          freshSession: fresh(current.session.createdAt, clock()),
          erasureAvailable: false as const,
        },
        "Account deletion readiness retrieved",
      );
    },
    async request(confirmation: string, ctx: RequestContext) {
      // Enforce at the service boundary in addition to the strict RPC input schema.
      if (confirmation !== ACCOUNT_DELETION_CONFIRMATION)
        return failed("Type the exact request confirmation", { code: "VALIDATION_FAILED" });
      const current = await session(ctx, true);
      if (!current) return denied();
      const now = clock();
      if (!fresh(current.session.createdAt, now)) return stale();
      return success(
        await repository.request(ctx.db, ctx.ownerId, now),
        "Account deletion request recorded; no data has been deleted",
      );
    },
    async cancel(id: string, ctx: RequestContext) {
      if (!(await session(ctx, true))) return denied();
      const canceled = await repository.cancel(ctx.db, ctx.ownerId, id, clock());
      return canceled
        ? success(canceled, "Account deletion request canceled")
        : failed("Pending account deletion request not found", { code: "NOT_FOUND" });
    },
  };
}
