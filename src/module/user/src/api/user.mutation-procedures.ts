import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { adminUserRecord, userInputs, userParams } from "../schema/user.schema.js";
import { userService as service } from "../services/user.service.js";
import { docs, userSample } from "./user.route-support.js";

export function userMutationProcedures() {
  return {
    suspend: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/admin/users/{id}/suspend",
          "User",
          docs("Suspend user", { ...userSample, suspended: true }),
        ),
      )
      .input(userInputs.suspend.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.suspend" }, userInputs.suspend, input, (req) =>
          service.suspend(context, userParams.parse(req.params).id, req.body.reason),
        ),
      ),
    unsuspend: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/admin/users/{id}/unsuspend",
          "User",
          docs("Unsuspend user", userSample),
        ),
      )
      .input(userInputs.unsuspend.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.unsuspend" }, userInputs.unsuspend, input, (req) =>
          service.unsuspend(context, userParams.parse(req.params).id),
        ),
      ),
  };
}
