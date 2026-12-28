import { useQuery } from "@tanstack/react-query";

import { categoriesList, categoryGet } from "./contracts.js";

export const categoriesListQueryOptions = categoriesList.query;

export const categoryGetQueryOptions = categoryGet.query;

export * from "./contracts.js";

export const callCategoryList = categoriesList.callEnvelope;
export const useCategoryList = (...args: Parameters<typeof categoriesList.query>) =>
  useQuery(categoriesList.query(...args));

export const callCategoryGet = categoryGet.callEnvelope;
export const useCategoryGet = (...args: Parameters<typeof categoryGet.query>) =>
  useQuery(categoryGet.query(...args));

export * from "./category.stats.query.js";
