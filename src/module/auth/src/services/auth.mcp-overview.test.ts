import { describe, expect, it } from "vitest";

import { mcpOverviewRecord } from "../schema/auth.security.schema.js";
import { getMcpOverview } from "./auth.mcp-overview.js";

const scopes = ["mcp:read", "mcp:write", "mcp:admin"];
describe("MCP overview", () => {
  it("returns the configured canonical local endpoint and exact supported scopes", () => {
    for (const base of [
      "http://localhost:4001",
      "http://127.0.0.1:4088",
      "http://[::1]:4001",
      "https://localhost:8443",
    ]) {
      const data = getMcpOverview(base);
      expect(data).toEqual({
        endpoint: `${base}/api/mcp`,
        available: true,
        scopes,
        mode: "local-only",
      });
      expect(mcpOverviewRecord.safeParse(data).success).toBe(true);
    }
    expect(getMcpOverview("http://localhost:4001/api/auth?unused=secret#fragment").endpoint).toBe(
      "http://localhost:4001/api/mcp",
    );
  });
  it("does not advertise an external, malformed, credentialed, or lookalike endpoint", () => {
    for (const base of [
      "https://timestate.in",
      "http://localhost.example.com:4001",
      "http://192.168.1.5:4001",
      "https://timestate.localhost",
      "not-a-url",
      "ftp://localhost:4001",
      "http://user:secret@localhost:4001",
    ]) {
      expect(getMcpOverview(base)).toEqual({
        endpoint: null,
        available: false,
        scopes,
        mode: "local-only",
      });
    }
  });
});
