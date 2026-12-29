import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

import { connectedAccountList, deviceAuthorizationRecord } from "./auth.security.schema.js";

const accountProfileExport = z.strictObject({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  emailVerified: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

const activeSessionExport = z.strictObject({
  userAgent: z.string().nullable(),
  ipAddress: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});

/** Account information only, not a full financial data or document export. */
export const accountDetailsExportRecord = z.strictObject({
  formatVersion: z.literal(1),
  dataScope: z.literal("account_details"),
  generatedAt: z.iso.datetime(),
  profile: accountProfileExport,
  connectedAccounts: connectedAccountList,
  activeSessions: z.array(activeSessionExport),
  mcpConsentScope: z.literal("configured_resource"),
  mcpConsents: z.array(deviceAuthorizationRecord.omit({ id: true })),
});

export type AccountDetailsExportRecord = z.infer<typeof accountDetailsExportRecord>;

export const privacyInputs = {
  exportAccountDetails: rpcProcedureInput({ body: z.strictObject({}) }),
};
