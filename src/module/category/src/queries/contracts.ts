import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { categoryRecord, listCategoriesRecord, taxonomyInputs } from "../schema/category.schema.js";

export const categoriesList = defineQueryProcedure(
  "category",
  "library/categoriesList",
  taxonomyInputs.categoriesList,
  listCategoriesRecord,
);

export const categoryGet = defineQueryProcedure(
  "category",
  "library/categoryGet",
  taxonomyInputs.categoryGet,
  categoryRecord,
);
