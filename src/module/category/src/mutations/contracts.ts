import { defineMutationProcedure } from "@timestate/feature-query-kit";

import { categoryRecord, taxonomyInputs } from "../schema/category.schema.js";

export const categorySet = defineMutationProcedure(
  "category",
  "privateFiles/categorySet",
  taxonomyInputs.categorySet,
  categoryRecord,
);
