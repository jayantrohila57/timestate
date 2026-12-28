import type { createRoleService } from "../services/role.service.js";

import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import { adminRoleRecord, adminRolesList, roleInputs, roleParams } from "../schema/role.schema.js";
import { docs, roleSample } from "./role.route-support.js";

export function roleQueryProcedures(service: ReturnType<typeof createRoleService>) {
  return {
    rolesList: authenticatedProcedure
      .meta(restRoute("GET", "/admin/roles", "Role", docs("List roles", { items: [roleSample] })))
      .input(roleInputs.rolesList.clientSchema)
      .output(timestateResponseSchema(adminRolesList))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.rolesList" }, roleInputs.rolesList, input, () =>
          service.listRoles(context),
        ),
      ),
    roleGet: authenticatedProcedure
      .meta(restRoute("GET", "/admin/roles/{id}", "Role", docs("Get role", roleSample)))
      .input(roleInputs.roleGet.clientSchema)
      .output(timestateResponseSchema(adminRoleRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.roleGet" }, roleInputs.roleGet, input, (req) =>
          service.getRole(context, roleParams.parse(req.params).id),
        ),
      ),
  };
}
