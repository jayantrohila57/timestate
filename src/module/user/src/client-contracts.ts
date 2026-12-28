import { defineProcedure } from "@timestate/feature-query-kit";
import { adminUserRecord, adminUsersList, userInputs } from "./schema/user.schema.js";
export const usersList = defineProcedure(
  "user",
  "admin/usersList",
  userInputs.usersList,
  adminUsersList,
);
export const userGet = defineProcedure(
  "user",
  "admin/userGet",
  userInputs.userGet,
  adminUserRecord,
);
export const suspend = defineProcedure(
  "user",
  "admin/suspend",
  userInputs.suspend,
  adminUserRecord,
);
export const unsuspend = defineProcedure(
  "user",
  "admin/unsuspend",
  userInputs.unsuspend,
  adminUserRecord,
);
