import type { TimestateRpcContext } from "@timestate/packages-rpc";

import {
  defaultAiProvider,
  deleteAiCredential,
  getAiSettings,
  modelOptions,
  setAiCredential,
} from "@timestate/packages-ai-provider";
import { getUserAiUsage, setUserAiPreference } from "@timestate/packages-db";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { aiInputs, aiPreferenceRecord, aiUsageRecord } from "../schema/auth.ai.schema.js";
import { trackAuth } from "./auth.route-support.js";

function allowed(context: TimestateRpcContext, action: string) {
  return context.user !== null && context.permissionPolicy.can(context.user, action);
}
const denied = () => failed("Access denied", { code: "FORBIDDEN" });
function docs(summary: string, data: unknown) {
  return {
    summary,
    description: `${summary} for the authenticated account only.`,
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      unauthorized: {
        summary: "Authentication required",
        value: failed("Authentication required", { code: "UNAUTHORIZED" }),
      },
    },
  };
}
export function aiProcedures() {
  return {
    aiPreference: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/auth/ai-preference",
          "Auth",
          docs("Read own AI preference", {
            enabled: true,
            provider: "ollama",
            availability: { ollama: true, google: false, gateway: false },
          }),
        ),
      )
      .input(aiInputs.read.clientSchema)
      .output(timestateResponseSchema(aiPreferenceRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "auth.aiPreference" }, aiInputs.read, input, async () => {
          context.resHeaders?.set("cache-control", "no-store");
          if (!(context.user && allowed(context, "get.aipreference"))) return denied();
          return success(
            await getAiSettings(context.database.db, context.user.id, context.env),
            "AI preference loaded",
          );
        }),
      ),
    updateAiPreference: authenticatedProcedure
      .meta(
        restRoute(
          "PATCH",
          "/auth/ai-preference",
          "Auth",
          docs("Update own AI preference", {
            enabled: false,
            provider: "ollama",
            availability: { ollama: true, google: false, gateway: false },
          }),
        ),
      )
      .input(aiInputs.update.clientSchema)
      .output(timestateResponseSchema(aiPreferenceRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.updateAiPreference" },
          aiInputs.update,
          input,
          (request) =>
            trackAuth(context, "update.aipreference", async () => {
              if (!(context.user && allowed(context, "update.aipreference"))) return denied();
              const current = await getAiSettings(
                context.database.db,
                context.user.id,
                context.env,
              );
              if (request.body.provider === "ollama" && !current.development)
                return failed("Ollama is development only", { code: "VALIDATION_FAILED" });
              const selection = request.body.modelSelection;
              if (
                selection &&
                (selection.provider !== (request.body.provider ?? current.provider) ||
                  !modelOptions[selection.provider][selection.purpose].includes(selection.modelId))
              )
                return failed("Unsupported model for this purpose", { code: "VALIDATION_FAILED" });
              await setUserAiPreference(
                context.database.db,
                context.user.id,
                request.body,
                defaultAiProvider(context.env),
              );
              return success(
                await getAiSettings(context.database.db, context.user.id, context.env),
                "AI preference saved",
              );
            }),
        ),
      ),
    updateAiCredential: authenticatedProcedure
      .meta(
        restRoute(
          "PUT",
          "/auth/ai-credential",
          "Auth",
          docs("Save or remove own AI provider key", { enabled: true, provider: "ollama" }),
        ),
      )
      .input(aiInputs.credential.clientSchema)
      .output(timestateResponseSchema(aiPreferenceRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "auth.updateAiCredential" },
          aiInputs.credential,
          input,
          (request) =>
            trackAuth(context, "update.aipreference", async () => {
              context.resHeaders?.set("cache-control", "no-store");
              if (!(context.user && allowed(context, "update.aipreference"))) return denied();
              const { provider, apiKey } = request.body;
              if (apiKey === null)
                await deleteAiCredential(context.database.db, context.user.id, provider);
              else
                await setAiCredential(
                  context.database.db,
                  context.user.id,
                  provider,
                  apiKey,
                  context.env,
                );
              return success(
                await getAiSettings(context.database.db, context.user.id, context.env),
                apiKey === null ? "Saved key removed" : "Provider key saved",
              );
            }),
        ),
      ),
    aiUsage: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/auth/ai-usage",
          "Auth",
          docs("Read own AI usage", {
            period: "all_time",
            calls: 0,
            successful: 0,
            failed: 0,
            pending: 0,
            inputTokens: null,
            outputTokens: null,
            embeddingTokens: null,
            knownTokenCalls: 0,
            unknownTokenCalls: 0,
            elapsedMs: 0,
            allowanceTokens: 2000000,
            chargedTokens: 0,
            reservedTokens: 0,
            remainingTokens: 2000000,
            byModel: [],
            byOperation: [
              "document_processing",
              "embedding",
              "search",
              "summarization",
              "chat",
            ].map((operation) => ({
              operation,
              calls: 0,
              inputTokens: null,
              outputTokens: null,
              embeddingTokens: null,
              chargedTokens: 0,
              reservedTokens: 0,
            })),
          }),
        ),
      )
      .input(aiInputs.read.clientSchema)
      .output(timestateResponseSchema(aiUsageRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "auth.aiUsage" }, aiInputs.read, input, async () => {
          context.resHeaders?.set("cache-control", "no-store");
          if (!(context.user && allowed(context, "get.aiusage"))) return denied();
          return success(
            aiUsageRecord.parse(await getUserAiUsage(context.database.db, context.user.id)),
            "AI usage loaded",
          );
        }),
      ),
  };
}
