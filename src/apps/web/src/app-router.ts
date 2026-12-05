import { healthRouter } from "@timestate/module/health";
import { rpcBase } from "@timestate/packages/rpc";

export const appRouter = rpcBase.router({
  health: healthRouter,
});

export type AppRouter = typeof appRouter;
