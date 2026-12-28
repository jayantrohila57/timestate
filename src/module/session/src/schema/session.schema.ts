import { z } from "zod";

import {
  managementId,
  managementPaged,
  managementPaging,
} from "@timestate/feature-auth/management-schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export const sessionsFilter = z.strictObject({
  ...managementPaging,
  activeOnly: z.enum(["true", "false"]).default("true"),
});
export const userParams = z.strictObject({ id: managementId });
export const sessionParams = z.strictObject({ id: managementId, sessionId: managementId });
const empty = z.strictObject({});
export const adminSessionRecord = z.object({
  id: z.string(),
  userId: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  active: z.boolean(),
});
export const adminSessionsList = managementPaged(adminSessionRecord);
export const revokedRecord = z.object({
  userId: z.string(),
  revoked: z.number().int().nonnegative(),
});
export type SessionsFilter = z.infer<typeof sessionsFilter>;
export const sessionInputs = {
  sessionsList: rpcProcedureInput({ body: empty, params: userParams, query: sessionsFilter }),
  sessionRevoke: rpcProcedureInput({ body: empty, params: sessionParams }),
  sessionsRevoke: rpcProcedureInput({ body: empty, params: userParams }),
};
