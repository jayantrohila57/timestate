import type { AnyRouter, Context } from "@orpc/server";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { createMcpHandler, McpServer, type ServerContext } from "@modelcontextprotocol/server";
import { onError } from "@orpc/server";

import {
  fastifyRequestToWebRequest,
  isTrustedLocalMcpRequest,
  sendWebResponseToFastify,
} from "./mcp.http.js";
import { createTimestateMcpRegistrar } from "./mcp.registrar.js";

export const MCP_PREFIX = "/api/mcp" as const;

type McpPrefix = `/${string}`;

export type RegisterMcpOnFastifyOptions<TContext extends Context> = {
  router: AnyRouter;
  allowedProcedurePaths: ReadonlySet<string>;
  createContext: (serverContext: ServerContext) => Promise<TContext> | TContext;
  prefix?: McpPrefix;
  localOnly?: boolean;
  allowedOrigins?: readonly string[];
  requestContext?: (request: Request) => Promise<TContext> | TContext;
  discover?: (context: TContext) => ReadonlySet<string>;
  authorizeRequest?: (
    request: Request,
    execute: (context: TContext) => Promise<Response>,
  ) => Promise<Response>;
  serverName?: string;
  serverVersion?: string;
  onError?: (error: unknown) => void;
  onToolCall?: (
    context: TContext,
    path: string,
    outcome: "success" | "failed" | "error",
  ) => Promise<void>;
};

export function registerMcpOnFastify<TContext extends Context>(
  server: FastifyInstance,
  options: RegisterMcpOnFastifyOptions<TContext>,
): void {
  const prefix: McpPrefix = options.prefix ?? MCP_PREFIX;
  if (options.discover && !options.requestContext && !options.authorizeRequest)
    throw new Error("Per-request discovery requires a request context");
  const makeRegistrar = (allowedPaths: ReadonlySet<string>) =>
    createTimestateMcpRegistrar(options.router, {
      allowedProcedurePaths: allowedPaths,
      clientInterceptors: [
        ...(options.onError ? [onError((error) => options.onError?.(error))] : []),
        async ({ context, path, next }) => {
          const key = path.join("/");
          let outcome: "success" | "failed" | "error" = "error";
          try {
            const result = await next();
            outcome =
              typeof result === "object" &&
              result !== null &&
              "status" in result &&
              result.status === "failed"
                ? "failed"
                : typeof result === "object" &&
                    result !== null &&
                    "status" in result &&
                    result.status === "error"
                  ? "error"
                  : "success";
            return result;
          } finally {
            if (options.onToolCall && allowedPaths.has(key))
              await options
                .onToolCall(context as TContext, key, outcome)
                .catch(() => options.onError?.(new Error("MCP audit recording failed")));
          }
        },
      ],
    });

  const authorizedContexts = new WeakMap<Request, TContext>();
  const mcpHttp = createMcpHandler(
    async ({ requestInfo }) => {
      const mcpServer = new McpServer({
        name: options.serverName ?? "timestate",
        version: options.serverVersion ?? "0.0.0",
      });
      if (options.requestContext && !requestInfo)
        throw new Error("MCP request context unavailable");
      const authorized = requestInfo ? authorizedContexts.get(requestInfo) : undefined;
      if (options.authorizeRequest && !authorized)
        throw new Error("MCP request was not authorized");
      const context =
        authorized ??
        (options.requestContext && requestInfo
          ? await options.requestContext(requestInfo)
          : undefined);
      const allowedPaths =
        context && options.discover
          ? new Set(
              [...options.discover(context)].filter((path) =>
                options.allowedProcedurePaths.has(path),
              ),
            )
          : options.allowedProcedurePaths;
      const registrar = makeRegistrar(allowedPaths);
      await registrar.register(mcpServer, {
        context: (serverContext: ServerContext) => context ?? options.createContext(serverContext),
      });
      return mcpServer;
    },
    { responseMode: "json", maxRequestBodySize: 15 * 1024 * 1024 },
  );

  const delegate = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (options.localOnly) {
      if (!isTrustedLocalMcpRequest(request, options.allowedOrigins)) {
        reply.code(403).send({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32000, message: "MCP is restricted to trusted local requests." },
        });
        return;
      }
      if (
        request.method !== "POST" ||
        (typeof request.body === "object" &&
          request.body !== null &&
          "method" in request.body &&
          request.body.method === "subscriptions/listen")
      ) {
        reply.code(405).send({
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32601,
            message: "Only local MCP request/response operations are supported.",
          },
        });
        return;
      }
    }
    reply.header("cache-control", "no-store");
    const webRequest = fastifyRequestToWebRequest(request);
    const parsedBody =
      request.method === "POST" && request.body !== undefined ? request.body : undefined;
    const execute = (context: TContext) => {
      authorizedContexts.set(webRequest, context);
      return mcpHttp.fetch(webRequest, { parsedBody });
    };
    const webResponse = options.authorizeRequest
      ? await options.authorizeRequest(webRequest, execute)
      : await mcpHttp.fetch(webRequest, { parsedBody });
    await sendWebResponseToFastify(reply, webResponse);
  };

  server.route({
    method: ["GET", "POST", "DELETE"],
    url: prefix,
    bodyLimit: 15 * 1024 * 1024,
    handler: delegate,
  });
  server.route({
    method: ["GET", "POST", "DELETE"],
    url: `${prefix}/*`,
    bodyLimit: 15 * 1024 * 1024,
    handler: delegate,
  });
}
