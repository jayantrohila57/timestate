import { z } from "zod";

import {
  adminUserRecord,
  managedRole,
  managementId,
} from "@timestate/feature-auth/management-schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export { adminUserRecord };
export const roleParams = z.strictObject({ id: managedRole });
export const userParams = z.strictObject({ id: managementId });
const empty = z.strictObject({});
const rolesBody = z.strictObject({
  roles: z
    .array(managedRole)
    .min(1)
    .max(3)
    .refine((v) => new Set(v).size === v.length, "Roles must be unique"),
});
export const adminRoleRecord = z.object({ id: managedRole, permissions: z.array(z.string()) });
export const adminRolesList = z.object({ items: z.array(adminRoleRecord) });
export const roleInputs = {
  rolesSet: rpcProcedureInput({ body: rolesBody, params: userParams }),
  rolesList: rpcProcedureInput({ body: empty }),
  roleGet: rpcProcedureInput({ body: empty, params: roleParams }),
};
