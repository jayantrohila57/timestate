import type { FastifyInstance } from "@timestate/packages/fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { createFastifyServer } from "@timestate/packages/fastify";
import { registerRpcOnFastify } from "@timestate/packages/rpc";

import { createTimestateRpcContext } from "@/rpc/rpc.context.js";
import { wiringFixtureRouter } from "./wiring.router.js";

export function createWiringTestServer(runtime: TimestateApiRuntime): FastifyInstance {
  const server = createFastifyServer({ logger: runtime.logger });

  registerRpcOnFastify(server, {
    router: wiringFixtureRouter,
    createContext: (request) => createTimestateRpcContext(runtime, request),
    onError: (error) => {
      runtime.logger.error({ err: error }, "wiring rpc handler error");
    },
  });

  return server;
}
