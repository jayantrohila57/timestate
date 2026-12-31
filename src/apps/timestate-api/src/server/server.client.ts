import type { ServerContext } from "@modelcontextprotocol/server";
import type { FastifyInstance } from "@timestate/packages/fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { mcpAuthChallenge, mcpResource, protectMcpBearer } from "@timestate/feature/auth";
import { registerNotificationsStream } from "@timestate/module/notifications";
import {
  timestateApiBrowserOrigins,
  timestateApiDirectBrowserOrigins,
} from "@timestate/packages/config";
import { createFastifyServer, registerTimestateBrowserCors } from "@timestate/packages/fastify";
import { MCP_PREFIX, registerMcpOnFastify } from "@timestate/packages/mcp";
import { configuredRedisRateLimiter } from "@timestate/packages/rate-limit";
import { registerRestOnFastify, registerRpcOnFastify } from "@timestate/packages/rpc";

import { appActionRegistry } from "@/actions/actions.catalog.js";
import { registerAuthCallbackRoutes } from "@/auth/auth.callback-routes.js";
import { registerMcpOAuthRoutes } from "@/mcp/mcp.oauth-routes.js";
import {
  createTimestateRpcContext,
  createTimestateRpcContextFromHttpHeaders,
} from "@/rpc/rpc.context";
import { rewriteLibraryUrl } from "@/rpc/rpc.library-compat.js";
import { createAppRouter, createMcpCompatibilityRouter } from "@/rpc/rpc.router";
import { registerFileContentRoute } from "./server.file-content.js";
import { registerApplicationRateLimit } from "./server.rate-limit.js";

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
  const server = createFastifyServer({
    logger: runtime.logger,
    rewriteUrl: (request) => rewriteLibraryUrl(request.url ?? "/"),
  });
  registerTimestateBrowserCors(server, {
    allowedOrigins: [
      ...timestateApiBrowserOrigins(runtime.env),
      new URL(runtime.env.BETTER_AUTH_URL).origin,
    ],
  });

  registerApplicationRateLimit(
    server,
    configuredRedisRateLimiter(runtime.env),
    runtime.env.VERCEL === "1",
  );

  const router = createAppRouter(runtime);
  const mcpAllowedProcedurePaths = collectMcpAllowedProcedurePaths(appActionRegistry);

  registerRpcOnFastify(server, {
    router,
    largeBodyRoutes: [{ path: "/library/fileUpload", bodyLimit: 14 * 1024 * 1024 }],
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: () => {
      runtime.logger.error("rpc handler error");
    },
  });

  registerRestOnFastify(server, {
    router,
    largeBodyRoutes: [{ path: "/library/files/upload", bodyLimit: 14 * 1024 * 1024 }],
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: () => {
      runtime.logger.error("rest handler error");
    },
  });

  registerFileContentRoute(server, runtime);
  registerNotificationsStream(server, (request, traceAuth) =>
    createTimestateRpcContext(runtime, request, traceAuth),
  );

  registerAuthCallbackRoutes(server, runtime);
  registerMcpOAuthRoutes(server, runtime);
  const resource = mcpResource(runtime.env.BETTER_AUTH_URL);
  registerMcpOnFastify(server, {
    router: createMcpCompatibilityRouter(router),
    allowedProcedurePaths: mcpAllowedProcedurePaths,
    localOnly: true,
    allowedOrigins: timestateApiDirectBrowserOrigins(runtime.env),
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
    onToolCall: async (context, path, outcome) => {
      if (context.user && mcpAllowedProcedurePaths.has(path))
        await runtime.auditRecorder.record({
          actionId: "invoke.mcp",
          actorId: context.user.id,
          targetType: "mcp",
          metadata: { tool: path, outcome },
        });
    },
    onError: () => {
      runtime.logger.error("mcp handler error");
    },
  });

  return server;
}
