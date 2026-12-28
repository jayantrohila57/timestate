import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const statDomains = [
  "files",
  "folders",
  "uploads",
  "activities",
  "notifications",
  "auth",
  "categories",
  "tags",
  "metadata",
  "audits",
] as const;
export const statDomain = z.enum(statDomains);
export const grain = z.enum(["hour", "day", "week", "month"]);
export const statsFilter = z.strictObject({
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  bucket: grain.default("day"),
});
export const statsInput = rpcProcedureInput({ body: z.strictObject({}), query: statsFilter });
const value = z.object({
  key: z.string(),
  count: z.number().int().nonnegative(),
  bytes: z.string().regex(/^\d+$/u),
});
export const statsData = z.object({
  domain: statDomain,
  from: z.iso.datetime(),
  to: z.iso.datetime(),
  bucket: grain,
  totalCount: z.number().int().nonnegative(),
  totalBytes: z.string().regex(/^\d+$/u),
  series: z.array(value),
  breakdown: z.array(value),
});
export type StatsDomain = z.infer<typeof statDomain>;
export type StatsFilter = z.infer<typeof statsFilter>;
export type Grain = z.infer<typeof grain>;
