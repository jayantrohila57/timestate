import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, rpcBase, runEnvelope } from "@timestate/packages-rpc";
import { statsData, statsFilter, statsInput } from "../schema/stats.schema.js";
import { getStats } from "../services/stats.service.js";

function docs(domain: string) {
  return {
    summary: domain + " stats",
    description: "UTC zero-filled buckets and exact decimal bytes",
    responseExamples: {
      success: {
        summary: "Success",
        value: success({
          domain,
          from: "2026-01-01T00:00:00.000Z",
          to: "2026-01-02T00:00:00.000Z",
          bucket: "day",
          totalCount: 0,
          totalBytes: "0",
          series: [{ key: "2026-01-01T00:00:00.000Z", count: 0, bytes: "0" }],
          breakdown: [],
        }),
      },
      forbidden: { summary: "Forbidden", value: failed("Forbidden", { code: "FORBIDDEN" }) },
      invalid: {
        summary: "Invalid range",
        value: failed("Invalid date range", { code: "VALIDATION_FAILED" }),
      },
    },
  };
}
export function createStatsRouter() {
  return rpcBase.router({
    files: authenticatedProcedure
      .meta(restRoute("GET", "/stats/files", "Stats", docs("files")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.files" }, statsInput, input, (req) =>
          getStats(context, "files", statsFilter.parse(req.query)),
        ),
      ),
    folders: authenticatedProcedure
      .meta(restRoute("GET", "/stats/folders", "Stats", docs("folders")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.folders" }, statsInput, input, (req) =>
          getStats(context, "folders", statsFilter.parse(req.query)),
        ),
      ),
    uploads: authenticatedProcedure
      .meta(restRoute("GET", "/stats/uploads", "Stats", docs("uploads")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.uploads" }, statsInput, input, (req) =>
          getStats(context, "uploads", statsFilter.parse(req.query)),
        ),
      ),
    activities: authenticatedProcedure
      .meta(restRoute("GET", "/stats/activities", "Stats", docs("activities")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.activities" }, statsInput, input, (req) =>
          getStats(context, "activities", statsFilter.parse(req.query)),
        ),
      ),
    notifications: authenticatedProcedure
      .meta(restRoute("GET", "/stats/notifications", "Stats", docs("notifications")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.notifications" }, statsInput, input, (req) =>
          getStats(context, "notifications", statsFilter.parse(req.query)),
        ),
      ),
    auth: authenticatedProcedure
      .meta(restRoute("GET", "/stats/auth", "Stats", docs("auth")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.auth" }, statsInput, input, (req) =>
          getStats(context, "auth", statsFilter.parse(req.query)),
        ),
      ),
    categories: authenticatedProcedure
      .meta(restRoute("GET", "/stats/categories", "Stats", docs("categories")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.categories" }, statsInput, input, (req) =>
          getStats(context, "categories", statsFilter.parse(req.query)),
        ),
      ),
    tags: authenticatedProcedure
      .meta(restRoute("GET", "/stats/tags", "Stats", docs("tags")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.tags" }, statsInput, input, (req) =>
          getStats(context, "tags", statsFilter.parse(req.query)),
        ),
      ),
    metadata: authenticatedProcedure
      .meta(restRoute("GET", "/stats/metadata", "Stats", docs("metadata")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.metadata" }, statsInput, input, (req) =>
          getStats(context, "metadata", statsFilter.parse(req.query)),
        ),
      ),
    audits: authenticatedProcedure
      .meta(restRoute("GET", "/stats/audits", "Stats", docs("audits")))
      .input(statsInput.clientSchema)
      .output(timestateResponseSchema(statsData))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "stats.audits" }, statsInput, input, (req) =>
          getStats(context, "audits", statsFilter.parse(req.query)),
        ),
      ),
  });
}
