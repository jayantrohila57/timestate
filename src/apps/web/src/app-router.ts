import { aiRouter } from "@timestate/module/ai";
import { systemRouter } from "@timestate/module/system";
import { rpcBase } from "@timestate/packages/rpc";

export const appRouter = rpcBase.router({
  ai: aiRouter,
  system: systemRouter,
});

export type AppRouter = typeof appRouter;
