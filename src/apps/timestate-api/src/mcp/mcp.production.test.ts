import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ApiHostRuntime } from "@timestate/feature/api-host";
import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";
import { MCP_PREFIX } from "@timestate/packages/mcp";
import { describe, expect, it, vi } from "vitest";
import { attachAppEventsServices } from "@/runtime/runtime.events.js";
import { attachAppPolicyServices } from "@/runtime/runtime.policy.js";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";
import { createServer } from "@/server/server.client.js";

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
  it("lists opted-in bank and health tools on /api/mcp", async () => {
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
      expect(response.statusCode).toBe(200);
      const payload = parseMcpResponseBody(response.body);
      expect(payload.error, JSON.stringify(payload)).toBeUndefined();
      const tools = (payload.result as { tools: Array<{ name: string }> }).tools;
      const names = tools.map((tool) => tool.name).sort();
      expect(names).toEqual(["bank_list", "session_whoami"]);
    } finally {
      await server.close();
    }
  });
});
