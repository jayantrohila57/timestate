import type { TimestateRpcContext } from "./rpc.types.js";

import { randomUUID } from "node:crypto";

import { os } from "@orpc/server";

import { unauthorizedResponse } from "./rpc.envelope.js";

const base = os.$context<TimestateRpcContext>();

const withRequestId = base.middleware(async ({ context, next }) => {
  const requestId = context.requestId || randomUUID();
  return next({ context: { requestId } });
});

const requireUser = base.middleware(async ({ context, next }, _input, done) => {
  if (context.user === null) {
    context.logger.warn(
      { module: "auth", requestId: context.requestId, errorCode: "UNAUTHORIZED" },
      "auth.unauthorized",
    );
    return done({ output: unauthorizedResponse(context) });
  }
  return next();
});

/** Anonymous + authenticated routes (`health.*`, …). */
export const publicProcedure = base.use(withRequestId);

/** Requires `context.user`; returns envelope `UNAUTHORIZED` when absent — no throw. */
export const authenticatedProcedure = publicProcedure.use(requireUser);

/** @deprecated Alias of `authenticatedProcedure`. */
export const protectedProcedure = authenticatedProcedure;

export const rpcBase = base;
