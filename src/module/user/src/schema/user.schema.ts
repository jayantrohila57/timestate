import { z } from "zod";

import {
  adminUserRecord,
  managedRole,
  managementId,
  managementPaged,
  managementPaging,
} from "@timestate/feature-auth/management-schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export { adminUserRecord };
export const usersFilter = z.strictObject({
  ...managementPaging,
  search: z.string().trim().max(200).optional(),
  role: managedRole.optional(),
  status: z.enum(["active", "suspended"]).optional(),
});
export const userParams = z.strictObject({ id: managementId });
const empty = z.strictObject({});
const suspendBody = z.strictObject({ reason: z.string().trim().min(1).max(200).optional() });
export const adminUsersList = managementPaged(adminUserRecord);
export type UsersFilter = z.infer<typeof usersFilter>;
export const userInputs = {
  usersList: rpcProcedureInput({ body: empty, query: usersFilter }),
  userGet: rpcProcedureInput({ body: empty, params: userParams }),
  suspend: rpcProcedureInput({ body: suspendBody, params: userParams }),
  unsuspend: rpcProcedureInput({ body: empty, params: userParams }),
};
