import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import {
  activityFilter,
  activityInputs,
  activityListData,
  activityRecord,
  recordParams,
} from "../schema/activity.schema.js";
import { activityService } from "../services/activity.service.js";

const sample = {
  id: "audit-example",
  actionId: "create.folder",
  actorId: "user-example",
  targetType: "folder",
  targetId: "example-folder",
  executionId: "request-example",
  occurredAt: "2026-01-01T00:00:00.000Z",
  outcome: "success",
  code: null,
};
function docs(summary: string, value: unknown) {
  return {
    summary,
    description: "Authenticated, permission-checked and scoped.",
    responseExamples: {
      success: { summary: "Success", value: success(value) },
      forbidden: { summary: "Forbidden", value: failed("Forbidden", { code: "FORBIDDEN" }) },
      notFound: { summary: "Not found", value: failed("Not found", { code: "NOT_FOUND" }) },
    },
  };
}
export function activityRoutes() {
  return {
    activityList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/activities",
          "Activity",
          docs("activityList", { items: [sample], total: 1, limit: 25, offset: 0 }),
        ),
      )
      .input(activityInputs.activityList.clientSchema)
      .output(timestateResponseSchema(activityListData))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.activityList" },
          activityInputs.activityList,
          input,
          (req) => activityService.list(context, activityFilter.parse(req.query), false),
        ),
      ),
    activityGet: authenticatedProcedure
      .meta(restRoute("GET", "/activities/{id}", "Activity", docs("activityGet", sample)))
      .input(activityInputs.activityGet.clientSchema)
      .output(timestateResponseSchema(activityRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.activityGet" },
          activityInputs.activityGet,
          input,
          (req) => activityService.get(context, recordParams.parse(req.params).id, false),
        ),
      ),
  };
}
