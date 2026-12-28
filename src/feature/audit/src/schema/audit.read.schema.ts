import { z } from "zod";

import { safeAdminSnapshot } from "./audit.safe-admin.schema.js";

const outcome = z.enum(["success", "failed", "error"]);
const baseFilter = z.strictObject({
  limit: z.coerce.number().min(1).max(100).int().default(25),
  offset: z.coerce.number().min(0).max(1000000).int().default(0),
  actionId: z.string().max(100).optional(),
  outcome: outcome.optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
});
export const activityFilter = baseFilter.refine(
  (v) => !(v.from && v.to) || v.from <= v.to,
  "Invalid time range",
);
export const auditFilter = baseFilter
  .extend({ actorId: z.string().min(1).max(200).optional() })
  .refine((v) => !(v.from && v.to) || v.from <= v.to, "Invalid time range");
export const recordParams = z.strictObject({ id: z.string().min(1).max(200) });
export const activityRecord = z.object({
  id: z.string(),
  actionId: z.string(),
  actorId: z.string().nullable(),
  targetType: z.string().nullable(),
  targetId: z.string().nullable(),
  executionId: z.string().nullable(),
  occurredAt: z.iso.datetime(),
  outcome: outcome.nullable(),
  code: z.string().nullable(),
  before: safeAdminSnapshot.nullable().optional(),
  after: safeAdminSnapshot.nullable().optional(),
  revoked: z.number().int().nonnegative().optional(),
});
export const activityListData = z.object({
  items: z.array(activityRecord),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export type ActivityFilter = z.infer<typeof auditFilter>;
