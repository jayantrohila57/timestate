import type { ApiHostRuntime } from "@timestate/feature/api-host";

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";
import { MCP_PREFIX } from "@timestate/packages/mcp";

import { createMcpTestHost } from "@/mcp/mcp.test-host.js";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id?: number | string;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
};

function parseMcpResponseBody(body: string): JsonRpcResponse {
  if (body.trimStart().startsWith("{")) {
    return JSON.parse(body) as JsonRpcResponse;
  }
  const dataLines = body
    .split("\n")
    .filter((line) => line.startsWith("data: "))
    .map((line) => line.slice("data: ".length));
  expect(dataLines.length, body).toBeGreaterThan(0);
  return JSON.parse(dataLines.at(-1) ?? "{}") as JsonRpcResponse;
}

function mcpPost(server: ReturnType<typeof createMcpTestHost>, body: object, cookie?: string) {
  return server.inject({
    method: "POST",
    url: MCP_PREFIX,
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      ...(cookie === undefined ? {} : { cookie }),
    },
    payload: body,
  });
}

async function mcpCall<T>(
  server: ReturnType<typeof createMcpTestHost>,
  method: string,
  params: object,
  options?: { id?: number; cookie?: string },
): Promise<T> {
  const response = await mcpPost(
    server,
    { jsonrpc: "2.0", id: options?.id ?? 1, method, params },
    options?.cookie,
  );
  expect(response.statusCode, response.body).toBe(200);
  const payload = parseMcpResponseBody(response.body);
  expect(payload.error, JSON.stringify(payload)).toBeUndefined();
  return payload.result as T;
}

function toolTextContent(result: {
  content?: Array<{ type: string; text?: string }>;
  structuredContent?: unknown;
}): string {
  const text = result.content?.find((block) => block.type === "text")?.text;
  expect(text, JSON.stringify(result)).toBeTruthy();
  return text ?? "";
}

describe("MCP test host (/api/mcp)", () => {
  function runtimeWithAuth(auth: ApiHostRuntime["auth"]): ApiHostRuntime {
    const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
    const logger = createLogger({ name: "timestate-api-mcp-test", level: "warn" });
    return {
      env,
      logger,
      database: {} as never,
      s3: { destroy: () => undefined } as never,
      objectStorage: { bucket: "test", ensureBucket: async () => undefined } as never,
      ollama: {} as never,
      auth,
      addShutdownHook: () => undefined,
    };
  }

  it("lists only registry-opted-in tools", async () => {
    const server = createMcpTestHost(
      runtimeWithAuth({ api: { getSession: async () => null } } as never),
    );

    try {
      const result = await mcpCall<{ tools: Array<{ name: string }> }>(server, "tools/list", {});
      const names = result.tools.map((tool) => tool.name).sort();
      expect(names).toEqual(["fixture_admin_read", "fixture_whoami"]);
    } finally {
      await server.close();
    }
  });

  it("runs the public read tool and enforces auth on protected tools", async () => {
    const auth = {
      api: {
        getSession: vi.fn(async ({ headers }: { headers: Headers }) => {
          const cookie = headers.get("cookie") ?? "";
          if (cookie.includes("fixture-user-session")) {
            return {
              user: { id: "fixture-user", role: "user", banned: false },
              session: { id: "fixture-user-session" },
            };
          }
          if (cookie.includes("fixture-admin-session")) {
            return {
              user: { id: "fixture-admin", role: "admin", banned: false },
              session: { id: "fixture-admin-session" },
            };
          }
          return null;
        }),
      },
    } as ApiHostRuntime["auth"];
    const runtime = runtimeWithAuth(auth);
    const observed = vi.fn(
      async (_owner: string | null, _path: string, _outcome: string) => undefined,
    );
    const server = createMcpTestHost(runtime, observed);

    try {
      const anonymousWhoami = await mcpCall<{
        content: Array<{ type: string; text?: string }>;
      }>(server, "tools/call", {
        name: "fixture_whoami",
        arguments: {},
      });
      expect(JSON.parse(toolTextContent(anonymousWhoami))).toMatchObject({
        status: "success",
        data: { authenticated: false, userId: null, roles: [] },
      });

      const userSession = "better-auth.fixture-user-session=fixture-user-session";

      const authedWhoami = await mcpCall<{
        content: Array<{ type: string; text?: string }>;
      }>(server, "tools/call", { name: "fixture_whoami", arguments: {} }, { cookie: userSession });
      expect(observed).toHaveBeenCalledWith("fixture-user", expect.any(String), "success");
      const whoamiData = JSON.parse(toolTextContent(authedWhoami)).data;
      expect(whoamiData.authenticated).toBe(true);
      expect(whoamiData.roles).toContain("user");

      const anonymousAdmin = await mcpCall<{
        content: Array<{ type: string; text?: string }>;
      }>(server, "tools/call", { name: "fixture_admin_read", arguments: {} });
      expect(JSON.parse(toolTextContent(anonymousAdmin))).toMatchObject({
        status: "failed",
        error: { code: "UNAUTHORIZED" },
      });

      const forbiddenAdmin = await mcpCall<{
        content: Array<{ type: string; text?: string }>;
      }>(
        server,
        "tools/call",
        { name: "fixture_admin_read", arguments: {} },
        { cookie: userSession },
      );
      expect(JSON.parse(toolTextContent(forbiddenAdmin))).toMatchObject({
        status: "failed",
        error: { code: "FORBIDDEN" },
      });

      expect(observed).toHaveBeenCalledWith("fixture-user", expect.any(String), "failed");
      const adminSession = "better-auth.fixture-admin-session=fixture-admin-session";

      const allowedAdmin = await mcpCall<{
        content: Array<{ type: string; text?: string }>;
      }>(
        server,
        "tools/call",
        { name: "fixture_admin_read", arguments: {} },
        { cookie: adminSession },
      );
      expect(JSON.parse(toolTextContent(allowedAdmin))).toMatchObject({
        status: "success",
        data: { secret: "admin-ok" },
      });

      const hidden = await mcpPost(server, {
        jsonrpc: "2.0",
        id: 99,
        method: "tools/call",
        params: { name: "fixture_internal_ping", arguments: {} },
      });
      const hiddenPayload = parseMcpResponseBody(hidden.body);
      expect(hiddenPayload.error?.message ?? "").toMatch(/not found|unknown/i);
    } finally {
      await server.close();
    }
  });
});
