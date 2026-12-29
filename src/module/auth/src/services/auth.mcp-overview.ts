import type { McpOverviewRecord } from "../schema/auth.security.schema.js";

import { mcpResource, mcpScopes } from "@timestate/feature-auth";

/** Report the canonical configured local endpoint, never an assumed browser origin or a public URL. */
export function getMcpOverview(baseUrl: string): McpOverviewRecord {
  let endpoint: string | null = null;
  try {
    const url = new URL(baseUrl);
    if (
      ["http:", "https:"].includes(url.protocol) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
      !url.username &&
      !url.password
    ) {
      endpoint = mcpResource(url.href);
    }
  } catch {
    // A malformed configuration cannot advertise an available endpoint.
  }
  return { endpoint, available: endpoint !== null, scopes: [...mcpScopes], mode: "local-only" };
}
