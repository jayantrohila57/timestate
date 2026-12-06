import { type ApiHostRuntime, createRpcContext } from "@timestate/feature/api-host";
import type { FastifyInstance } from "@timestate/packages/fastify";
import { createFastifyServer } from "@timestate/packages/fastify";
import { registerRestOnFastify, registerRpcOnFastify } from "@timestate/packages/rpc";
import { createAppRouter } from "@/rpc/rpc.router";

export function createServer(runtime: ApiHostRuntime): FastifyInstance {
  const server = createFastifyServer({ logger: runtime.logger });

  const router = createAppRouter(runtime);
  registerRpcOnFastify(server, {
    router,
    createContext: (request) => createRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rpc handler error");
    },
  });

  registerRestOnFastify(server, {
    router,
    createContext: (request) => createRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "rest handler error");
    },
  });

  return server;
}
