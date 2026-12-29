import type { TimestateAuth } from "@timestate/feature-auth";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { CreateAuthRpcRouterOptions } from "../services/auth.service.js";

import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  accountDeletionOverviewRecord,
  accountDeletionRequestRecord,
  deletionInputs,
} from "../schema/auth.deletion.schema.js";
import { createAccountDeletionService } from "../services/auth.deletion.service.js";
import { trackAuth } from "./auth.route-support.js";

const denied = () => failed("Access denied", { code: "FORBIDDEN" });
const may = (ctx: TimestateRpcContext, action: string) =>
  !!ctx.user && !ctx.mcpScopes && ctx.permissionPolicy.can(ctx.user, action);
const serviceContext = (ctx: TimestateRpcContext, headers: Readonly<Record<string, string>>) => ({
  db: ctx.database.db,
  ownerId: ctx.user?.id ?? "",
  headers,
  mcpScopes: ctx.mcpScopes,
});
const time = "2026-01-01T00:00:00.000Z";
const pending = {
  id: "c45a9db2-bd58-4b63-aaca-27ddd389f301",
  status: "pending",
  requestedAt: time,
  canceledAt: null,
};
const examples = (value: unknown) => ({
  success: { summary: "Success", value: success(value) },
  unauthorized: {
    summary: "Authentication required",
    value: failed("Authentication required", { code: "UNAUTHORIZED" }),
  },
  forbidden: { summary: "Access denied", value: denied() },
});
export function accountDeletionProcedures(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
) {
  const service = createAccountDeletionService(auth, baseUrl, options);
  return {
    accountDeletion: authenticatedProcedure
      .meta(
        restRoute("GET", "/auth/account-deletion", "Auth", {
          summary: "Read own account deletion readiness",
          description:
            "Reports the durable request status, recent browser sign-in eligibility and owner-scoped database record counts. Permanent erasure is not available; the inventory is not a physical storage scan.",
          responseExamples: examples({
            request: null,
            freshSession: true,
            erasureAvailable: false,
            inventory: {
              fileRecords: 0,
              folderRecords: 0,
              uploadRecords: 0,
              uploadChunkRecords: 0,
            },
          }),
        }),
      )
      .input(deletionInputs.read.clientSchema)
      .output(timestateResponseSchema(accountDeletionOverviewRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.accountDeletion" },
          deletionInputs.read,
          input,
          async (request) => {
            context.resHeaders?.set("cache-control", "no-store");
            if (!may(context, "get.accountdeletion")) return denied();
            return service.overview(serviceContext(context, request.headers));
          },
        ),
      ),
    requestAccountDeletion: authenticatedProcedure
      .meta(
        restRoute("POST", "/auth/account-deletion", "Auth", {
          summary: "Record a pending account deletion request",
          description:
            "Requires a recent authenticated browser session and explicit typed confirmation. Records a durable cancellable request only. No erasure, data removal, suspension, automatic processing or guaranteed completion.",
          responseExamples: examples(pending),
        }),
      )
      .input(deletionInputs.request.clientSchema)
      .output(timestateResponseSchema(accountDeletionRequestRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.requestAccountDeletion" },
          deletionInputs.request,
          input,
          (request) =>
            trackAuth(context, "request.accountdeletion", async () => {
              context.resHeaders?.set("cache-control", "no-store");
              if (!may(context, "request.accountdeletion")) return denied();
              return service.request(
                request.body.confirmation,
                serviceContext(context, request.headers),
              );
            }),
        ),
      ),
    cancelAccountDeletion: authenticatedProcedure
      .meta(
        restRoute("DELETE", "/auth/account-deletion/{id}", "Auth", {
          summary: "Cancel own pending account deletion request",
          description:
            "Cancels only a matching pending request belonging to the authenticated owner. Does not remove data or account records.",
          responseExamples: examples({ ...pending, status: "canceled", canceledAt: time }),
        }),
      )
      .input(deletionInputs.cancel.clientSchema)
      .output(timestateResponseSchema(accountDeletionRequestRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.cancelAccountDeletion" },
          deletionInputs.cancel,
          input,
          (request) =>
            trackAuth(context, "cancel.accountdeletion", async () => {
              context.resHeaders?.set("cache-control", "no-store");
              if (!may(context, "cancel.accountdeletion")) return denied();
              return service.cancel(
                String(request.params.id),
                serviceContext(context, request.headers),
              );
            }),
        ),
      ),
  };
}
