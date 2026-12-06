import { toNextJsHandler } from "better-auth/next-js";
import { getDeps } from "@/core/runtime/deps";

type AuthRouteHandler = ReturnType<typeof toNextJsHandler>;

let authRouteHandler: AuthRouteHandler | undefined;

export function getAuthRouteHandler(): AuthRouteHandler {
  authRouteHandler ??= toNextJsHandler(getDeps().auth);
  return authRouteHandler;
}
