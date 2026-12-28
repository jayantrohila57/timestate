import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { adminRoleRecord, adminRolesList, roleInputs } from "../schema/role.schema.js";

export const rolesList = defineQueryProcedure(
  "role",
  "admin/rolesList",
  roleInputs.rolesList,
  adminRolesList,
);

export const roleGet = defineQueryProcedure(
  "role",
  "admin/roleGet",
  roleInputs.roleGet,
  adminRoleRecord,
);
