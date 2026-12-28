import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { adminUserRecord, userInputs } from "../schema/user.schema.js";

export const suspend = defineMutationProcedure(
  "user",
  "admin/suspend",
  userInputs.suspend,
  adminUserRecord,
);

export const unsuspend = defineMutationProcedure(
  "user",
  "admin/unsuspend",
  userInputs.unsuspend,
  adminUserRecord,
);
