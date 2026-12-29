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
/** Browser access derives from actual sessions; no inferred or trusted hardware identities. */
export const personalBrowserAccess = z.strictObject({
  sessionCount: z.number().int().nonnegative(),
  otherSessionCount: z.number().int().nonnegative(),
  physicalDeviceRegistrationAvailable: z.literal(false),
});
export const personalInputs = {
  read: rpcProcedureInput({ body: empty }),
  update: rpcProcedureInput({ body: z.strictObject({ name: z.string().trim().min(1).max(100) }) }),
  revoke: rpcProcedureInput({ params: z.strictObject({ id: z.string().min(1) }), body: empty }),
  changePassword: rpcProcedureInput({
    body: z.strictObject({
      currentPassword: z.string().min(1).max(128).meta({ format: "password", writeOnly: true }),
      newPassword: z.string().min(8).max(128).meta({ format: "password", writeOnly: true }),
    }),
  }),
  revokeOthers: rpcProcedureInput({ body: empty }),
};
