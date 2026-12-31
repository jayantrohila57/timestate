import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { safeAppReturnTo } from "@timestate/packages/config";
import { sendWebResponseToFastify } from "@timestate/packages/mcp";
import { setSafeSpanFields, withSafeSpan } from "@timestate/packages-logger";

/** Only the required public callbacks are exposed. Better Auth validates OTP/OAuth state and issues cookies. */
export function registerAuthCallbackRoutes(server: FastifyInstance, runtime: TimestateApiRuntime) {
  const apiOrigin = new URL(runtime.env.BETTER_AUTH_URL).origin;
  const webOrigin = new URL(runtime.env.TIMESTATE_WEB_ORIGIN).origin;
  const fallback = new URL("/en-IN/overview", webOrigin).href;
  const defaultError = new URL("/en-IN/sign-in?authError=1", webOrigin).href;
  const forward = async (req: FastifyRequest, reply: FastifyReply, path: string) => {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers))
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    const incoming = new URL(req.url, apiOrigin);
    const url = new URL(path, apiOrigin);
    url.search = incoming.search;
    if (path.endsWith("/magic-link/verify")) {
      url.searchParams.set(
        "callbackURL",
        safeAppReturnTo(url.searchParams.get("callbackURL"), { webOrigin }, fallback),
      );
      url.searchParams.delete("newUserCallbackURL");
      const err = url.searchParams.get("errorCallbackURL");
      let safeError = defaultError;
      try {
        if (err) {
          const parsed = new URL(err);
          if (
            parsed.origin === webOrigin &&
            !parsed.username &&
            !parsed.password &&
            /^\/(en-IN|en-US|hi-IN|ur-IN)\/sign-in\/?$/u.test(parsed.pathname)
          )
            safeError = new URL(`${parsed.pathname}?authError=1`, webOrigin).href;
        }
      } catch {
        /* use fixed error page */
      }
      url.searchParams.set("errorCallbackURL", safeError);
    }
    const response = await withSafeSpan("auth.callback", { module: "auth" }, async (span) => {
      const result = await runtime.auth.handler(new Request(url, { method: "GET", headers }));
      setSafeSpanFields(span, { statusCode: result.status });
      return result;
    });
    const safeHeaders = new Headers(response.headers);
    safeHeaders.set("cache-control", "no-store");
    safeHeaders.set("referrer-policy", "no-referrer");
    await sendWebResponseToFastify(
      reply,
      new Response(response.body, { status: response.status, headers: safeHeaders }),
    );
  };
  for (const path of [
    "/api/auth/callback/google",
    "/api/auth/callback/github",
    "/api/auth/magic-link/verify",
  ] as const)
    server.get(path, (req, reply) => forward(req, reply, path));
}
