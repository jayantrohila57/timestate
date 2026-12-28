import { defineProcedure } from "@timestate/feature-query-kit";
import { categoryRecord, listCategoriesRecord, taxonomyInputs } from "./schema/category.schema.js";
export const categoriesList = defineProcedure(
  "category",
  "privateFiles/categoriesList",
  taxonomyInputs.categoriesList,
  listCategoriesRecord,
);
export const categoryGet = defineProcedure(
  "category",
  "privateFiles/categoryGet",
  taxonomyInputs.categoryGet,
  categoryRecord,
);
export const categorySet = defineProcedure(
  "category",
  "privateFiles/categorySet",
  taxonomyInputs.categorySet,
  categoryRecord,
);
