import type { TimestateAuth } from "@timestate/feature-auth";
import type { CreateAuthRpcRouterOptions } from "../services/auth.service.js";

import { failed, success } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  connectionProvider,
  socialLinkOutput,
  startSocialLinkInput,
  unlinkSocialAccountInput,
} from "../schema/auth.connection.schema.js";
import { mutationOutput } from "../schema/auth.schema.js";
import { createConnectionService } from "../services/auth.connection.service.js";
import { trackAuth } from "./auth.route-support.js";

const denied = () => failed("Access denied", { code: "FORBIDDEN" });
export function connectionProcedures(
  auth: TimestateAuth,
  baseUrl: string,
  options: CreateAuthRpcRouterOptions = {},
) {
  const service = createConnectionService(auth, baseUrl, options);
  return {
    startSocialLink: authenticatedProcedure
      .meta(
        restRoute("POST", "/auth/connected-accounts/link", "Auth", {
          summary: "Start linking a social sign-in provider",
          description:
            "Start an explicitly authorized Google or GitHub OAuth flow for the current verified account; provider callback completes the link. Does not merge accounts.",
          responseExamples: {
            success: {
              summary: "Provider authorization started",
              value: success({ url: "https://accounts.google.com/o/oauth2/v2/auth" }),
            },
            forbidden: { summary: "Permission required", value: denied() },
            conflict: {
              summary: "Provider already connected",
              value: failed("Provider is already connected", { code: "CONFLICT" }),
            },
          },
        }),
      )
      .input(startSocialLinkInput.clientSchema)
      .output(socialLinkOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof startSocialLinkInput, { url: string }>(
          context,
          { procedure: "auth.startSocialLink" },
          startSocialLinkInput,
          input,
          (request) =>
            trackAuth(context, "link.connectedaccounts", () =>
              context.user &&
              context.permissionPolicy.can(context.user, "link.connectedaccounts") &&
              !context.mcpScopes
                ? service.link(request.body, {
                    db: context.database.db,
                    ownerId: context.user.id,
                    headers: request.headers,
                    responseHeaders: context.resHeaders,
                    clientIp: context.clientIp,
                  })
                : Promise.resolve(denied()),
            ),
        ),
      ),
    unlinkSocialAccount: authenticatedProcedure
      .meta(
        restRoute("DELETE", "/auth/connected-accounts/{provider}", "Auth", {
          summary: "Unlink an own social sign-in provider",
          description:
            "Unlinks only the authenticated user's own Google or GitHub connection. The session must be fresh and a verified configured sign-in method must remain.",
          responseExamples: {
            success: { summary: "Provider disconnected", value: success(null) },
            forbidden: { summary: "Permission required", value: denied() },
            lastMethod: {
              summary: "Last usable method protected",
              value: failed(
                "Keep at least one verified sign-in method before disconnecting this provider",
                { code: "VALIDATION_FAILED" },
              ),
            },
          },
        }),
      )
      .input(unlinkSocialAccountInput.clientSchema)
      .output(mutationOutput)
      .handler(({ context, input }) =>
        runEnvelope<typeof unlinkSocialAccountInput, null>(
          context,
          { procedure: "auth.unlinkSocialAccount" },
          unlinkSocialAccountInput,
          input,
          (request) =>
            trackAuth(context, "unlink.connectedaccounts", () =>
              context.user &&
              context.permissionPolicy.can(context.user, "unlink.connectedaccounts") &&
              !context.mcpScopes
                ? service.unlink(connectionProvider.parse(request.params.provider), {
                    db: context.database.db,
                    ownerId: context.user.id,
                    headers: request.headers,
                    responseHeaders: context.resHeaders,
                    clientIp: context.clientIp,
                  })
                : Promise.resolve(denied()),
            ),
        ),
      ),
  };
}
