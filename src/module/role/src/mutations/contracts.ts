import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { adminUserRecord, roleInputs } from "../schema/role.schema.js";

export const rolesSet = defineMutationProcedure(
  "role",
  "admin/rolesSet",
  roleInputs.rolesSet,
  adminUserRecord,
);
