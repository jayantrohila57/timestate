import type { PermissionPolicy } from "@timestate/feature-permissions";

import { createRoleService } from "../services/role.service.js";
import { roleMutationProcedures } from "./role.mutation-procedures.js";
import { roleQueryProcedures } from "./role.query-procedures.js";

export function roleAdminRoutes(policy: PermissionPolicy) {
  const service = createRoleService(policy);
  return { ...roleQueryProcedures(service), ...roleMutationProcedures(service) };
}
