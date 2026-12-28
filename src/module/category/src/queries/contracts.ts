import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { categoryRecord, listCategoriesRecord, taxonomyInputs } from "../schema/category.schema.js";

export const categoriesList = defineQueryProcedure(
  "category",
  "privateFiles/categoriesList",
  taxonomyInputs.categoriesList,
  listCategoriesRecord,
);

export const categoryGet = defineQueryProcedure(
  "category",
  "privateFiles/categoryGet",
  taxonomyInputs.categoryGet,
  categoryRecord,
);
