import { mcpResource } from "@timestate/feature-auth";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { authSecurityRepository } from "../repositories/auth.security.repository.js";
import { personalInputs } from "../schema/auth.personal.schema.js";
import { mutationOutput } from "../schema/auth.schema.js";
import {
  connectedAccountList,
  deviceAuthorizationList,
  mcpOverviewRecord,
} from "../schema/auth.security.schema.js";
import { getMcpOverview } from "../services/auth.mcp-overview.js";
import { revokeMcpAuthorization } from "../services/auth.mcp-revoke.js";
import { trackAuth } from "./auth.route-support.js";

const denied = () => failed("Access denied", { code: "FORBIDDEN" });
function docs(summary: string, description: string) {
  return {
    summary,
    description,
    responseExamples: {
      success: { summary: "No linked accounts or grants", value: success([]) },
      unauthorized: {
        summary: "Authentication required",
        value: failed("Authentication required", { code: "UNAUTHORIZED" }),
      },
    },
  };
}
export function securityProcedures(baseUrl: string) {
  return {
    mcpOverview: authenticatedProcedure
      .meta(
        restRoute("GET", "/auth/mcp-overview", "Auth", {
          summary: "Read MCP overview",
          description:
            "Return the server-configured local-only MCP endpoint and supported authorization scopes. External deployments do not advertise an endpoint.",
          responseExamples: {
            success: {
              summary: "Local MCP availability",
              value: success(getMcpOverview("http://localhost:4001")),
            },
            unavailable: {
              summary: "Public origin is not exposed",
              value: success(getMcpOverview("https://timestate.example")),
            },
            unauthorized: {
              summary: "Authentication required",
              value: failed("Authentication required", { code: "UNAUTHORIZED" }),
            },
          },
        }),
      )
      .input(personalInputs.read.clientSchema)
      .output(timestateResponseSchema(mcpOverviewRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.mcpOverview" },
          personalInputs.read,
          input,
          async () => {
            context.resHeaders?.set("cache-control", "no-store");
            if (
              !(
                context.user &&
                context.permissionPolicy.can(context.user, "list.deviceauthorizations")
              )
            )
              return denied();
            return success(getMcpOverview(baseUrl), "MCP overview retrieved");
          },
        ),
      ),
    revokeMcpAuthorization: authenticatedProcedure
      .meta(
        restRoute("DELETE", "/auth/device-authorizations/{id}", "Auth", {
          summary: "Revoke MCP application authorization",
          description:
            "Revoke the authenticated owner's consent and current-resource tokens for the selected MCP application. Does not remove the client or browser session.",
          responseExamples: {
            success: { summary: "Authorization revoked", value: success(null) },
            unauthorized: {
              summary: "Authentication required",
              value: failed("Authentication required", { code: "UNAUTHORIZED" }),
            },
            missing: {
              summary: "Authorization not found",
              value: failed("MCP authorization not found", { code: "NOT_FOUND" }),
            },
          },
        }),
      )
      .input(personalInputs.revoke.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.revokeMcpAuthorization" },
          personalInputs.revoke,
          input,
          (request) =>
            trackAuth(context, "revoke.deviceauthorization", async () => {
              context.resHeaders?.set("cache-control", "no-store");
              if (
                !(
                  context.user &&
                  context.permissionPolicy.can(context.user, "revoke.deviceauthorization")
                )
              )
                return denied();
              const overview = getMcpOverview(baseUrl);
              if (!overview.endpoint)
                return failed("MCP authorization management is local only", { code: "FORBIDDEN" });
              return revokeMcpAuthorization(
                context.database.db,
                context.user.id,
                String(request.params.id),
                overview.endpoint,
              );
            }),
        ),
      ),
    connectedAccounts: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/auth/connected-accounts",
          "Auth",
          docs(
            "List connected accounts",
            "List the authenticated user's linked Google and GitHub accounts without credentials or external account identifiers.",
          ),
        ),
      )
      .input(personalInputs.read.clientSchema)
      .output(timestateResponseSchema(connectedAccountList))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.connectedAccounts" },
          personalInputs.read,
          input,
          async () => {
            context.resHeaders?.set("cache-control", "no-store");
            if (
              !(
                context.user && context.permissionPolicy.can(context.user, "list.connectedaccounts")
              )
            )
              return denied();
            return success(
              await authSecurityRepository.connectedAccounts(context.database.db, context.user.id),
              "Connected accounts retrieved",
            );
          },
        ),
      ),
    deviceAuthorizations: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/auth/device-authorizations",
          "Auth",
          docs(
            "List authorized MCP applications",
            "List the authenticated user's persisted consents for this Timestate MCP resource. Approval represents consent, not a physical device or current token validity. Consent has no last-use or expiration timestamp.",
          ),
        ),
      )
      .input(personalInputs.read.clientSchema)
      .output(timestateResponseSchema(deviceAuthorizationList))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.deviceAuthorizations" },
          personalInputs.read,
          input,
          async () => {
            context.resHeaders?.set("cache-control", "no-store");
            if (
              !(
                context.user &&
                context.permissionPolicy.can(context.user, "list.deviceauthorizations")
              )
            )
              return denied();
            return success(
              await authSecurityRepository.deviceAuthorizations(
                context.database.db,
                context.user.id,
                mcpResource(baseUrl),
              ),
              "Device authorizations retrieved",
            );
          },
        ),
      ),
  };
}
