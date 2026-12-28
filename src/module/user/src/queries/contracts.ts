import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { adminUserRecord, adminUsersList, userInputs } from "../schema/user.schema.js";

export const usersList = defineQueryProcedure(
  "user",
  "admin/usersList",
  userInputs.usersList,
  adminUsersList,
);

export const userGet = defineQueryProcedure(
  "user",
  "admin/userGet",
  userInputs.userGet,
  adminUserRecord,
);
