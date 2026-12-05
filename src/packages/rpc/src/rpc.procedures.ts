import { randomUUID } from "node:crypto";
import { os } from "@orpc/server";
import type { TimestateRpcContext } from "./rpc.types.js";

const base = os.$context<TimestateRpcContext>();

const withRequestId = base.middleware(async ({ context, next }) => {
  const requestId = context.requestId || randomUUID();
  return next({ context: { requestId } });
});

/** Auth: check `context.user` inside handlers via `unauthorizedResponse()` — do not throw. */
export const publicProcedure = base.use(withRequestId);

export const protectedProcedure = publicProcedure;

export const rpcBase = base;
