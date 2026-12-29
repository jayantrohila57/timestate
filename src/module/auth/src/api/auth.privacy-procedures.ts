import { mcpResource } from "@timestate/feature-auth";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { getAccountDetailsExport } from "../repositories/auth.privacy.repository.js";
import { accountDetailsExportRecord, privacyInputs } from "../schema/auth.privacy.schema.js";
import { trackAuth } from "./auth.route-support.js";

const exampleTime = "2026-01-01T00:00:00.000Z";

export function privacyProcedures(baseUrl: string) {
  return {
    exportAccountDetails: authenticatedProcedure
      .meta(
        restRoute("GET", "/auth/account-details-export", "Auth", {
          summary: "Export own account details",
          description:
            "Returns an account-only JSON snapshot of the authenticated user's profile, linked social providers, active session metadata, and persisted MCP consents for the configured Timestate resource. Excludes tokens, passwords, provider external IDs, credentials, and financial document data. Not a complete financial export or legal/policy consent statement.",
          responseExamples: {
            success: {
              summary: "Account details snapshot",
              value: success({
                formatVersion: 1,
                dataScope: "account_details",
                generatedAt: exampleTime,
                profile: {
                  id: "example-owner",
                  name: "Example",
                  email: "user@example.com",
                  emailVerified: true,
                  createdAt: exampleTime,
                  updatedAt: exampleTime,
                },
                connectedAccounts: [],
                activeSessions: [],
                mcpConsentScope: "configured_resource",
                mcpConsents: [],
              }),
            },
            unauthorized: {
              summary: "Authentication required",
              value: failed("Authentication required", { code: "UNAUTHORIZED" }),
            },
            forbidden: {
              summary: "Access denied",
              value: failed("Access denied", { code: "FORBIDDEN" }),
            },
            notFound: {
              summary: "Account not found",
              value: failed("Account not found", { code: "NOT_FOUND" }),
            },
          },
        }),
      )
      .input(privacyInputs.exportAccountDetails.clientSchema)
      .output(timestateResponseSchema(accountDetailsExportRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.exportAccountDetails" },
          privacyInputs.exportAccountDetails,
          input,
          async () => {
            context.resHeaders?.set("cache-control", "no-store");
            if (
              !(
                context.user &&
                context.permissionPolicy.can(context.user, "get.accountdetailsexport")
              )
            ) {
              return failed("Access denied", { code: "FORBIDDEN" });
            }
            const actorId = context.user.id;
            return trackAuth(context, "get.accountdetailsexport", async () => {
              const snapshot = await getAccountDetailsExport(
                context.database.db,
                actorId,
                mcpResource(baseUrl),
              );
              return snapshot
                ? success(snapshot, "Account details export generated")
                : failed("Account not found", { code: "NOT_FOUND" });
            });
          },
        ),
      ),
  };
}
