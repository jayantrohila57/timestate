import { createMcpHandler, McpServer, type ServerContext } from "@modelcontextprotocol/server";
import type { AnyRouter, Context } from "@orpc/server";
import { onError } from "@orpc/server";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { fastifyRequestToWebRequest, sendWebResponseToFastify } from "./mcp.http.js";
import { createTimestateMcpRegistrar } from "./mcp.registrar.js";

export const MCP_PREFIX = "/api/mcp" as const;

type McpPrefix = `/${string}`;

export type RegisterMcpOnFastifyOptions<TContext extends Context> = {
  router: AnyRouter;
  allowedProcedurePaths: ReadonlySet<string>;
  createContext: (serverContext: ServerContext) => Promise<TContext> | TContext;
  prefix?: McpPrefix;
  serverName?: string;
  serverVersion?: string;
  onError?: (error: unknown) => void;
};

export function registerMcpOnFastify<TContext extends Context>(
  server: FastifyInstance,
  options: RegisterMcpOnFastifyOptions<TContext>,
): void {
  const prefix: McpPrefix = options.prefix ?? MCP_PREFIX;
  const registrar = createTimestateMcpRegistrar(options.router, {
    allowedProcedurePaths: options.allowedProcedurePaths,
    clientInterceptors:
      options.onError === undefined
        ? undefined
        : [
            onError((error) => {
              options.onError?.(error);
            }),
          ],
  });

  const mcpHttp = createMcpHandler(
    async () => {
      const mcpServer = new McpServer({
        name: options.serverName ?? "timestate",
        version: options.serverVersion ?? "0.0.0",
      });
      await registrar.register(mcpServer, {
        context: (serverContext: ServerContext) => options.createContext(serverContext),
      });
      return mcpServer;
    },
    { responseMode: "json" },
  );

  const delegate = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const webRequest = fastifyRequestToWebRequest(request);
    const parsedBody =
      request.method === "POST" && request.body !== undefined ? request.body : undefined;
    const webResponse = await mcpHttp.fetch(webRequest, { parsedBody });
    await sendWebResponseToFastify(reply, webResponse);
  };

  server.route({ method: ["GET", "POST", "DELETE"], url: prefix, handler: delegate });
  server.route({ method: ["GET", "POST", "DELETE"], url: `${prefix}/*`, handler: delegate });
}
