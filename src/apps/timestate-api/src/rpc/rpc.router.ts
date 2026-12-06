import type { ApiHostRuntime } from "@timestate/feature/api-host";
import { createAuthRpcRouter } from "@timestate/feature/auth";
import { healthRouter } from "@timestate/module/health";
import { rpcBase } from "@timestate/packages/rpc";

export function createAppRouter(runtime: Pick<ApiHostRuntime, "auth" | "env">) {
  return rpcBase.router({
    auth: createAuthRpcRouter(runtime.auth, runtime.env.BETTER_AUTH_URL),
    health: healthRouter,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;
