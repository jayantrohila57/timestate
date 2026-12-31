import type { IncomingHttpHeaders } from "node:http";
import type { ServerContext } from "@modelcontextprotocol/server";
import type { FastifyInstance } from "@timestate/packages/fastify";

import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { type ApiHostRuntime, createRpcContextFromHttpHeaders } from "@timestate/feature/api-host";
import { createMcpFixtureRouter, mcpFixtureActionRegistry } from "@timestate/module/mcp/fixture";
import { createFastifyServer } from "@timestate/packages/fastify";
import { MCP_PREFIX, registerMcpOnFastify } from "@timestate/packages/mcp";

function headersFromRequest(request: Request | undefined): IncomingHttpHeaders {
  if (request === undefined) {
    return {};
  }
  const headers: IncomingHttpHeaders = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });
  return headers;
}

export function createMcpTestHost(
  runtime: ApiHostRuntime,
  onToolCall?: (owner: string | null, path: string, outcome: string) => Promise<void>,
): FastifyInstance {
  const server = createFastifyServer({ logger: runtime.logger });
  const router = createMcpFixtureRouter();
  const allowedProcedurePaths = collectMcpAllowedProcedurePaths(mcpFixtureActionRegistry);

  registerMcpOnFastify<Awaited<ReturnType<typeof createRpcContextFromHttpHeaders>>>(server, {
    router,
    allowedProcedurePaths,
    prefix: MCP_PREFIX,
    serverName: "timestate-mcp-fixture",
    serverVersion: "0.0.0",
    createContext: (serverContext: ServerContext) =>
      createRpcContextFromHttpHeaders(runtime, headersFromRequest(serverContext.http?.req)),
    ...(onToolCall
      ? {
          onToolCall: (context, path, outcome) =>
            onToolCall(context.user?.id ?? null, path, outcome),
        }
      : {}),
    onError: (error) => {
      runtime.logger.error({ err: error }, "mcp handler error");
    },
  });

  return server;
}
