import { z } from "zod";

/** A persisted linked social account; no external account IDs, credentials, or tokens. */
export const connectedAccountRecord = z.strictObject({
  provider: z.enum(["google", "github"]),
  connectedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const connectedAccountList = z.array(connectedAccountRecord);
export type ConnectedAccountRecord = z.infer<typeof connectedAccountRecord>;

/** A consented MCP application, not a physical device or proof of a currently valid token. */
export const deviceAuthorizationRecord = z.strictObject({
  id: z.string(),
  name: z.string(),
  status: z.enum(["approved", "disabled"]),
  scopes: z.array(z.enum(["mcp:read", "mcp:write", "mcp:admin"])),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  lastUsedAt: z.null(),
  expiresAt: z.null(),
});
export const deviceAuthorizationList = z.array(deviceAuthorizationRecord);
export type DeviceAuthorizationRecord = z.infer<typeof deviceAuthorizationRecord>;

export const mcpOverviewRecord = z.strictObject({
  endpoint: z.url().nullable(),
  available: z.boolean(),
  scopes: z.array(z.enum(["mcp:read", "mcp:write", "mcp:admin"])),
  mode: z.literal("local-only"),
});
export type McpOverviewRecord = z.infer<typeof mcpOverviewRecord>;
