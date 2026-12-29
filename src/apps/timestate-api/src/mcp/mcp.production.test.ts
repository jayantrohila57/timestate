import type { ApiHostRuntime } from "@timestate/feature/api-host";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";
import { MCP_PREFIX } from "@timestate/packages/mcp";

import { attachAppEventsServices } from "@/runtime/runtime.events.js";
import { attachAppPolicyServices } from "@/runtime/runtime.policy.js";
import { createServer } from "@/server/server.client.js";
import { localCallbackOrigin } from "./mcp.oauth-routes.js";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function testRuntime(): TimestateApiRuntime {
  const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
  const logger = createLogger({ name: "timestate-api-mcp", level: "warn" });
  const base: ApiHostRuntime = {
    env,
    logger,
    database: {} as never,
    s3: { destroy: vi.fn() } as never,
    objectStorage: { bucket: "test", ensureBucket: vi.fn() } as never,
    ollama: {} as never,
    auth: { api: { getSession: vi.fn().mockResolvedValue(null) } } as ApiHostRuntime["auth"],
    addShutdownHook: vi.fn(),
  };
  return attachAppEventsServices(attachAppPolicyServices(base));
}

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id?: number | string;
  result?: unknown;
  error?: { code: number; message: string };
};

function parseMcpResponseBody(body: string): JsonRpcResponse {
  if (body.trimStart().startsWith("{")) {
    return JSON.parse(body) as JsonRpcResponse;
  }
  const dataLines = body
    .split("\n")
    .filter((line) => line.startsWith("data: "))
    .map((line) => line.slice("data: ".length));
  return JSON.parse(dataLines.at(-1) ?? "{}") as JsonRpcResponse;
}

describe("production MCP mount", () => {
  it("limits allowed OAuth callback origins to native loopback ports", () => {
    expect(localCallbackOrigin("http://127.0.0.1:8765/callback")).toBe("http://127.0.0.1:8765");
    expect(localCallbackOrigin("http://localhost:3456/return")).toBe("http://localhost:3456");
    for (const value of [
      null,
      "https://example.invalid/callback",
      "http://localhost.evil.invalid:8765/callback",
      "http://localhost/callback",
      "http://user:pass@127.0.0.1:8765/callback",
      "http://127.0.0.1:8765/callback#fragment",
    ])
      expect(localCallbackOrigin(value)).toBeUndefined();
  });
  it("allows same-origin form referrers but rejects null or foreign origins", async () => {
    const server = createServer(testRuntime());
    try {
      const response = await server.inject({
        method: "GET",
        url: "/mcp-auth/consent?invalid=1",
        headers: { host: "localhost:4001" },
      });
      expect(response.statusCode).toBe(400);
      expect(response.headers["referrer-policy"]).toBe("same-origin");
      expect(response.headers["content-security-policy"]).toContain("form-action 'self'");
      for (const origin of ["null", "https://untrusted.example.invalid"]) {
        const rejected = await server.inject({
          method: "POST",
          url: "/mcp-auth/consent",
          headers: {
            host: "localhost:4001",
            origin,
            "content-type": "application/x-www-form-urlencoded",
          },
          payload: "accept=true",
        });
        expect(rejected.statusCode).toBe(403);
      }
    } finally {
      await server.close();
    }
  });
  it("challenges unauthenticated MCP clients without exposing tool discovery", async () => {
    const server = createServer(testRuntime());
    try {
      const response = await server.inject({
        method: "POST",
        url: MCP_PREFIX,
        headers: {
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
        },
        payload: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
      });
      expect(response.statusCode).toBe(401);
      expect(response.headers["www-authenticate"]).toContain("resource_metadata");
      const payload = parseMcpResponseBody(response.body);
      expect(payload.error).toBeDefined();
    } finally {
      await server.close();
    }
  });
});
