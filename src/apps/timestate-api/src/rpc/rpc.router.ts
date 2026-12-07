import { createAuthRpcRouter } from "@timestate/feature/auth";
import { createBankRouter } from "@timestate/module/bank";
import { healthRouter } from "@timestate/module/health";
import { timestateApiBrowserOrigins } from "@timestate/packages/config";
import { rpcBase } from "@timestate/packages/rpc";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

export function createAppRouter(runtime: TimestateApiRuntime) {
  return rpcBase.router({
    auth: createAuthRpcRouter(runtime.auth, runtime.env.BETTER_AUTH_URL, {
      clientOrigins: timestateApiBrowserOrigins(runtime.env),
    }),
    health: healthRouter,
    bank: createBankRouter({ policy: runtime.permissionPolicy }),
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;
