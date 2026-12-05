import type { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./core/intl/routing";

const handleI18nRouting = createMiddleware(routing);

export function proxy(request: NextRequest) {
  return handleI18nRouting(request);
}

export const config = {
  /** Localized UI only — `/api/*` stays unprefixed. */
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
