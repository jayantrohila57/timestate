import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  activityInputs,
  activityListData,
  activityRecord,
  auditFilter,
  recordParams,
} from "../schema/audit.schema.js";
import { auditService as activityService } from "../services/audit.service.js";
import { docs, sample } from "./audit.route-support.js";

export function auditQueryProcedures() {
  return {
    auditList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/audits",
          "Audit",
          docs("auditList", { items: [sample], total: 1, limit: 25, offset: 0 }),
        ),
      )
      .input(activityInputs.auditList.clientSchema)
      .output(timestateResponseSchema(activityListData))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.auditList" },
          activityInputs.auditList,
          input,
          (req) => activityService.list(context, auditFilter.parse(req.query), true),
        ),
      ),
    auditGet: authenticatedProcedure
      .meta(restRoute("GET", "/audits/{id}", "Audit", docs("auditGet", sample)))
      .input(activityInputs.auditGet.clientSchema)
      .output(timestateResponseSchema(activityRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.auditGet" },
          activityInputs.auditGet,
          input,
          (req) => activityService.get(context, recordParams.parse(req.params).id, true),
        ),
      ),
  };
}
