import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { collectMcpAllowedProcedurePaths } from "@timestate/feature/actions";
import { createTimestateMcpRegistrar } from "@timestate/packages/mcp";
import { appRouter } from "@/core/rpc/router";
import { createRpcContextFromHeaders } from "@/core/rpc/rpc-context";
import { appActionRegistry } from "@/core/runtime/app-actions";
import { getDeps } from "@/core/runtime/deps";

export const MCP_PATH = "/api/mcp" as const;

const allowedProcedurePaths = collectMcpAllowedProcedurePaths(appActionRegistry);

const mcpRegistrar = createTimestateMcpRegistrar(appRouter, {
  allowedProcedurePaths,
});

const mcpHttpHandler = createMcpHandler(
  async () => {
    const server = new McpServer({
      name: "timestate",
      // biome-ignore lint/complexity/useLiteralKeys: Node types require bracket access for npm_package_version
      version: process.env["npm_package_version"] ?? "0.0.0",
    });
    await mcpRegistrar.register(server, {
      context: async (serverContext) => {
        const deps = getDeps();
        const request = serverContext.http?.req;
        if (request === undefined) {
          throw new Error("MCP HTTP request missing on context");
        }
        const headers = new Headers(request.headers);
        return createRpcContextFromHeaders(deps, headers);
      },
    });
    return server;
  },
  {
    legacy: "stateless",
    onerror: (error) => {
      getDeps().logger.error({ err: error }, "mcp handler error");
    },
  },
);

export async function handleMcpRequest(request: Request): Promise<Response> {
  const deps = getDeps();
  deps.logger.info({ method: request.method, url: new URL(request.url).pathname }, "mcp request");
  return mcpHttpHandler.fetch(request);
}
