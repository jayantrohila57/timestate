import type {
  FastifyInstance,
  FastifyRequest,
  RawServerDefault,
  RouteGenericInterface,
} from "fastify";

import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fastify";
import { ResponseHeadersHandlerPlugin } from "@orpc/server/plugins";

export const RPC_PREFIX = "/api/rpc" as const;

type RpcPrefix = `/${string}`;

type RpcHandlerRouter = ConstructorParameters<typeof RPCHandler>[0];

export type RegisterRpcOnFastifyOptions = {
  /** App `appRouter` — oRPC infers procedure context; not narrowed here to avoid `Context` mismatch. */
  router: unknown;
  prefix?: RpcPrefix;
  createContext: (
    request: FastifyRequest<RouteGenericInterface, RawServerDefault>,
  ) => Promise<unknown> | unknown;
  onError?: (error: unknown) => void;
  largeBodyRoutes?: readonly { path: string; bodyLimit: number }[];
};

export function registerRpcOnFastify(
  server: FastifyInstance,
  options: RegisterRpcOnFastifyOptions,
): void {
  const prefix: RpcPrefix = options.prefix ?? RPC_PREFIX;
  const interceptors =
    options.onError === undefined
      ? undefined
      : [
          onError((error) => {
            options.onError?.(error);
          }),
        ];

  const rpcHandler = new RPCHandler(options.router as RpcHandlerRouter, {
    interceptors,
    plugins: [new ResponseHeadersHandlerPlugin()],
  });

  const delegate = async (
    request: FastifyRequest<RouteGenericInterface, RawServerDefault>,
    reply: Parameters<typeof rpcHandler.handle>[1],
  ): Promise<void> => {
    const { matched } = await rpcHandler.handle(request, reply, {
      prefix,
      context: () => options.createContext(request),
    });

    if (!matched) {
      await reply.code(404).type("text/plain").send("Not Found");
    }
  };

  for (const { path, bodyLimit } of options.largeBodyRoutes ?? []) {
    server.post(`${prefix}${path}`, { bodyLimit }, delegate);
  }
  server.all(prefix, delegate);
  server.all(`${prefix}/*`, delegate);
}
