import { type ApiHostRuntime, createRpcContext } from "@timestate/feature/api-host";
import type { FastifyInstance } from "@timestate/packages/fastify";
import { createFastifyServer } from "@timestate/packages/fastify";
import { registerRpcOnFastify } from "@timestate/packages/rpc";
import { createAppRouter } from "@/rpc/rpc.router";

export function createServer(runtime: ApiHostRuntime): FastifyInstance {
  const server = createFastifyServer({ logger: runtime.logger });

  registerRpcOnFastify(server, {
    router: createAppRouter(runtime),
    createContext: (request) => createRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rpc handler error");
    },
  });

  return server;
}
