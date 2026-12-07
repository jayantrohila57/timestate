import type { ServerContext } from "@modelcontextprotocol/server";
import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { timestateApiBrowserOrigins } from "@timestate/packages/config";
import type { FastifyInstance } from "@timestate/packages/fastify";
import { createFastifyServer, registerTimestateBrowserCors } from "@timestate/packages/fastify";
import { MCP_PREFIX, registerMcpOnFastify } from "@timestate/packages/mcp";
import { registerRestOnFastify, registerRpcOnFastify } from "@timestate/packages/rpc";
import { appActionRegistry } from "@/actions/actions.catalog.js";
import {
  createTimestateRpcContext,
  createTimestateRpcContextFromHttpHeaders,
} from "@/rpc/rpc.context";
import { createAppRouter } from "@/rpc/rpc.router";
import type { TimestateApiRuntime } from "@/runtime/runtime.types";

function headersFromMcpRequest(
  request: Request | undefined,
): import("node:http").IncomingHttpHeaders {
  if (request === undefined) {
    return {};
  }
  const headers: import("node:http").IncomingHttpHeaders = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });
  return headers;
}

export function createServer(runtime: TimestateApiRuntime): FastifyInstance {
  const server = createFastifyServer({ logger: runtime.logger });
  registerTimestateBrowserCors(server, {
    allowedOrigins: timestateApiBrowserOrigins(runtime.env),
  });

  const router = createAppRouter(runtime);
  const mcpAllowedProcedurePaths = collectMcpAllowedProcedurePaths(appActionRegistry);

  registerRpcOnFastify(server, {
    router,
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rpc handler error");
    },
  });

  registerRestOnFastify(server, {
    router,
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rest handler error");
    },
  });

  registerMcpOnFastify(server, {
    router,
    allowedProcedurePaths: mcpAllowedProcedurePaths,
    prefix: MCP_PREFIX,
    serverName: "timestate-api",
    serverVersion: "0.0.0",
    createContext: (serverContext: ServerContext) =>
      createTimestateRpcContextFromHttpHeaders(
        runtime,
        headersFromMcpRequest(serverContext.http?.req),
      ),
    onError: (error) => {
      runtime.logger.error({ err: error }, "mcp handler error");
    },
  });

  return server;
}
