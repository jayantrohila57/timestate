import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
import type { AppRouter } from "@/core/rpc/router";

let browserClient: RouterClient<AppRouter> | undefined;

/** Typed oRPC client for Client Components (same-origin `/api/rpc`). */
export function getRpcClient(): RouterClient<AppRouter> {
  browserClient ??= createORPCClient(
    new RPCLink({
      url: "/api/rpc",
      fetch: (request, init) => globalThis.fetch(request, { ...init, credentials: "include" }),
    }),
  );
  return browserClient;
}
