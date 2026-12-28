import { defineProcedure } from "@timestate/feature-query-kit";
import {
  adminRoleRecord,
  adminRolesList,
  adminUserRecord,
  roleInputs,
} from "./schema/role.schema.js";
export const rolesSet = defineProcedure(
  "role",
  "admin/rolesSet",
  roleInputs.rolesSet,
  adminUserRecord,
);
export const rolesList = defineProcedure(
  "role",
  "admin/rolesList",
  roleInputs.rolesList,
  adminRolesList,
);
export const roleGet = defineProcedure(
  "role",
  "admin/roleGet",
  roleInputs.roleGet,
  adminRoleRecord,
);
