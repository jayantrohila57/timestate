import type { createRoleService } from "../services/role.service.js";

import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { adminUserRecord, roleInputs, userParams } from "../schema/role.schema.js";
import { docs, userSample } from "./role.route-support.js";

export function roleMutationProcedures(service: ReturnType<typeof createRoleService>) {
  return {
    rolesSet: authenticatedProcedure
      .meta(restRoute("PUT", "/admin/users/{id}/roles", "Role", docs("Set user roles", userSample)))
      .input(roleInputs.rolesSet.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.rolesSet" }, roleInputs.rolesSet, input, (req) =>
          service.setRoles(context, userParams.parse(req.params).id, req.body.roles),
        ),
      ),
  };
}
