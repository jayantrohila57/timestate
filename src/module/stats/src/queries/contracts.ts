import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { statsData, statsInput } from "../schema/stats.schema.js";

export const files = defineQueryProcedure("stats", "stats/files", statsInput, statsData);

export const folders = defineQueryProcedure("stats", "stats/folders", statsInput, statsData);

export const uploads = defineQueryProcedure("stats", "stats/uploads", statsInput, statsData);

export const activities = defineQueryProcedure("stats", "stats/activities", statsInput, statsData);

export const notifications = defineQueryProcedure(
  "stats",
  "stats/notifications",
  statsInput,
  statsData,
);

export const auth = defineQueryProcedure("stats", "stats/auth", statsInput, statsData);

export const categories = defineQueryProcedure("stats", "stats/categories", statsInput, statsData);

export const tags = defineQueryProcedure("stats", "stats/tags", statsInput, statsData);

export const metadata = defineQueryProcedure("stats", "stats/metadata", statsInput, statsData);

export const audits = defineQueryProcedure("stats", "stats/audits", statsInput, statsData);
