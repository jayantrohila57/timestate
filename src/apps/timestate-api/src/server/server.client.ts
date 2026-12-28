import type { ServerContext } from "@modelcontextprotocol/server";
import type { FastifyInstance } from "@timestate/packages/fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { mcpAuthChallenge, mcpResource, protectMcpBearer } from "@timestate/feature/auth";
import { registerNotificationsStream } from "@timestate/module/notifications";
import { timestateApiBrowserOrigins } from "@timestate/packages/config";
import { createFastifyServer, registerTimestateBrowserCors } from "@timestate/packages/fastify";
import { MCP_PREFIX, registerMcpOnFastify } from "@timestate/packages/mcp";
import { registerRestOnFastify, registerRpcOnFastify } from "@timestate/packages/rpc";

import { appActionRegistry } from "@/actions/actions.catalog.js";
import { registerMcpOAuthRoutes } from "@/mcp/mcp.oauth-routes.js";
import {
  createTimestateRpcContext,
  createTimestateRpcContextFromHttpHeaders,
} from "@/rpc/rpc.context";
import { createAppRouter } from "@/rpc/rpc.router";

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
    largeBodyRoutes: [{ path: "/privateFiles/fileUpload", bodyLimit: 14 * 1024 * 1024 }],
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rpc handler error");
    },
  });

  registerRestOnFastify(server, {
    router,
    largeBodyRoutes: [{ path: "/files/upload", bodyLimit: 14 * 1024 * 1024 }],
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rest handler error");
    },
  });

  registerNotificationsStream(server, (request) => createTimestateRpcContext(runtime, request));

  registerMcpOAuthRoutes(server, runtime);
  const resource = mcpResource(runtime.env.BETTER_AUTH_URL);
  registerMcpOnFastify(server, {
    router,
    allowedProcedurePaths: mcpAllowedProcedurePaths,
    localOnly: true,
    allowedOrigins: timestateApiBrowserOrigins(runtime.env),
    authorizeRequest: async (request, execute) => {
      if (request.headers.has("authorization")) {
        return protectMcpBearer(
          runtime.auth,
          runtime.database.db,
          resource,
          async (req, identity) => {
            const cleanHeaders = headersFromMcpRequest(req);
            delete cleanHeaders.cookie;
            delete cleanHeaders.authorization;
            const context = await createTimestateRpcContextFromHttpHeaders(runtime, cleanHeaders);
            return execute({ ...context, user: identity.user, mcpScopes: identity.scopes });
          },
        )(request);
      }
      const context = await createTimestateRpcContextFromHttpHeaders(
        runtime,
        headersFromMcpRequest(request),
      );
      return context.user ? execute(context) : mcpAuthChallenge(resource);
    },
    discover: (context) =>
      collectMcpAllowedProcedurePaths(
        appActionRegistry,
        (action) =>
          action.mcp?.public === true ||
          (context.user !== null &&
            context.permissionPolicy.can(context.user, action.id) &&
            (!context.mcpScopes ||
              (context.mcpScopes.includes("mcp:read") &&
                (action.mcp?.readOnly === true || context.mcpScopes.includes("mcp:write")) &&
                (!(
                  action.module === "user" ||
                  action.module === "role" ||
                  action.module === "session" ||
                  action.module === "audit" ||
                  action.id === "stats.audits"
                ) ||
                  context.mcpScopes.includes("mcp:admin"))))),
      ),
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
