import type { RouterClient } from "@orpc/server";
import { createRouterClient } from "@orpc/server";
import { headers } from "next/headers";
import { type AppRouter, appRouter } from "@/core/rpc/router";
import { createRpcContextFromHeaders } from "@/core/rpc/rpc-context";
import { getDeps } from "@/core/runtime/deps";

export type ServerRpcClient = RouterClient<AppRouter>;

/** Typed oRPC client for Server Components (in-process router, per-request context). */
export async function getServerRpcClient(): Promise<ServerRpcClient> {
  const headerList = await headers();
  const deps = getDeps();

  return createRouterClient(appRouter, {
    context: async () => createRpcContextFromHeaders(deps, headerList),
  });
}
