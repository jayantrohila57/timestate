import { z } from "zod";

import {
  privateFilesAction,
  privateFilesRepository,
  routeDocs,
} from "@timestate/module-private-files";
import { AiPolicyError } from "@timestate/packages-ai-provider";
import {
  failed,
  rpcProcedureInput,
  success,
  timestateResponseSchema,
} from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { ragSearchInput, ragSearchResult } from "../ai/rag/rag.contracts.js";
import { searchDocumentRag } from "../ai/rag/rag.service.js";

const input = rpcProcedureInput({ body: ragSearchInput.strict() });
export function ragSearchProcedure() {
  return authenticatedProcedure
    .meta(
      restRoute(
        "POST",
        "/library/rag/search",
        "Library · Document Search",
        routeDocs("Search owner-scoped local document index", [], false),
      ),
    )
    .input(input.clientSchema)
    .output(timestateResponseSchema(z.array(ragSearchResult)))
    .handler(({ context, input: raw }) =>
      runEnvelope(context, { procedure: "library.ragSearch" }, input, raw, (req) =>
        privateFilesAction(context, "search.metadata", req.body.fileId, async () => {
          if (!context.user) return failed("Unauthorized", { code: "UNAUTHORIZED" });
          if (
            req.body.fileId &&
            !(await privateFilesRepository.findFile(
              context.database.db,
              context.user.id,
              req.body.fileId,
            ))
          )
            return failed("File not found", { code: "NOT_FOUND" });
          try {
            return success(
              await searchDocumentRag(context, context.user.id, req.body),
              "Document search completed",
            );
          } catch (err) {
            if (err instanceof AiPolicyError)
              return failed(
                err.code === "AI_DISABLED"
                  ? "AI is disabled in Settings. Enable AI to search the document index."
                  : err.code === "AI_QUOTA_EXCEEDED"
                    ? "AI token allowance exhausted. Review usage in Settings."
                    : err.code === "AI_RATE_LIMITED"
                      ? "AI is temporarily busy. Retry your search after the cooldown."
                      : "AI provider changed or is unavailable. Review AI Settings.",
                { code: err.code },
              );
            return failed("Document search is unavailable; retry later", {
              code: "RAG_SEARCH_UNAVAILABLE",
            });
          }
        }),
      ),
    );
}
