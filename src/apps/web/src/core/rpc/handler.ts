import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { appRouter } from "@/core/rpc/router";
import { createRpcContext } from "@/core/rpc/rpc-context";
import { getDeps } from "@/core/runtime/deps";

export const RPC_PREFIX = "/api/rpc" as const;

const rpcHandler = new RPCHandler(appRouter, {
  interceptors: [
    onError((error) => {
      getDeps().logger.error({ err: error }, "rpc handler error");
    }),
  ],
});

export async function handleRpcRequest(request: Request): Promise<Response> {
  const deps = getDeps();
  const pathname = new URL(request.url).pathname;
  deps.logger.info({ method: request.method, url: pathname }, "request");

  const { matched, response } = await rpcHandler.handle(request, {
    prefix: RPC_PREFIX,
    context: await createRpcContext(deps, request),
  });

  if (!matched || response === undefined) {
    return new Response("Not Found", { status: 404 });
  }

  return response;
}
