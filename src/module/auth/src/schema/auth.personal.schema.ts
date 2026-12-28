import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

const empty = z.strictObject({});
export const personalProfile = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  emailVerified: z.boolean(),
  createdAt: z.iso.datetime(),
});
export const personalSession = z.object({
  id: z.string(),
  current: z.boolean(),
  userAgent: z.string().nullable(),
  ipAddress: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});
export const personalSessions = z.array(personalSession);
export const personalInputs = {
  read: rpcProcedureInput({ body: empty }),
  update: rpcProcedureInput({ body: z.strictObject({ name: z.string().trim().min(1).max(100) }) }),
  revoke: rpcProcedureInput({ params: z.strictObject({ id: z.string().min(1) }), body: empty }),
};
