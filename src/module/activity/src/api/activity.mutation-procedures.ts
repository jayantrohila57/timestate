import { z } from "zod";

import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { activityInputs, preferenceChangeCategory } from "../schema/activity.schema.js";
import { reportPreferenceChange } from "../services/activity.preference.service.js";
import { docs } from "./activity.route-support.js";

export function activityMutationProcedures() {
  return {
    reportPreferenceChange: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/activities/preference-change",
          "Activity",
          docs("Report browser preference change", null),
        ),
      )
      .input(activityInputs.reportPreferenceChange.clientSchema)
      .output(timestateResponseSchema(z.null()))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "activity.reportPreferenceChange" },
          activityInputs.reportPreferenceChange,
          input,
          (req) =>
            reportPreferenceChange(context, preferenceChangeCategory.parse(req.body.category)),
        ),
      ),
  };
}
