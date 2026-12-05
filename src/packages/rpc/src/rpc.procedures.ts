import { randomUUID } from "node:crypto";
import { ORPCError, os } from "@orpc/server";
import type { TimestateRpcContext } from "./rpc.types.js";

const base = os.$context<TimestateRpcContext>();

const withRequestId = base.middleware(async ({ context, next }) => {
  const requestId = context.requestId || randomUUID();
  return next({ context: { requestId } });
});

const requireUser = base.middleware(async ({ context, next }) => {
  if (!context.user) {
    throw new ORPCError("UNAUTHORIZED");
  }
  return next({ context: { user: context.user } });
});

export const publicProcedure = base.use(withRequestId);

export const protectedProcedure = base.use(withRequestId).use(requireUser);

export const rpcBase = base;
