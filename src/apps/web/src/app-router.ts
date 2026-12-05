import { systemRouter } from "@timestate/module/system";
import { rpcBase } from "@timestate/packages/rpc";

export const appRouter = rpcBase.router({
  system: systemRouter,
});

export type AppRouter = typeof appRouter;
