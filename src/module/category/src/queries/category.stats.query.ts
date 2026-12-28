import { useQuery } from "@tanstack/react-query";

import { categoryStats } from "./category.stats.contract.js";

export { categoryStats };
export const categoryStatsQueryOptions = categoryStats.query;
export const callCategoryStats = categoryStats.callEnvelope;
export const useCategoryStats = (...args: Parameters<typeof categoryStats.query>) =>
  useQuery(categoryStats.query(...args));

export {
  callCategoryStats as callStatsCategories,
  categoryStatsQueryOptions as categoriesQueryOptions,
  useCategoryStats as useStatsCategories,
};
