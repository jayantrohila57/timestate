import type { DistributedRateLimiter, FixedWindowPolicy } from "@timestate/packages/rate-limit";
import type { FastifyInstance, FastifyRequest } from "fastify";

import { isIP } from "node:net";

import { failed } from "@timestate/packages/errors";

import { rewriteLibraryUrl } from "@/rpc/rpc.library-compat.js";

type RequestScope = "auth" | "upload" | "mcp" | "api";
const policies: Record<RequestScope, FixedWindowPolicy> = {
  auth: { limit: 100, windowMs: 60_000 },
  upload: { limit: 600, windowMs: 60_000 },
  mcp: { limit: 120, windowMs: 60_000 },
  api: { limit: 600, windowMs: 60_000 },
};

export function requestRateLimitScope(url: string, method: string): RequestScope | undefined {
  if (method === "OPTIONS") return undefined;
  const raw = url.split("?")[0] ?? "/";
  let path = raw;
  try {
    path = decodeURIComponent(raw);
  } catch {
    /* malformed routes safely use generic scope */
  }
  // Only public liveness routes are exempt; other health/identity endpoints still have a rate budget.
  if (/^\/api\/(?:rest\/health\/db\/ok|rpc\/health\/db\/ok)\/?$/u.test(path)) return undefined;
  if (path.startsWith("/.well-known/") || /^\/mcp-auth(?:\/|$)/u.test(path)) return "mcp";
  path = rewriteLibraryUrl(path);
  if (!path.startsWith("/api/") && path !== "/api") return undefined;
  if (/^\/api\/(?:auth(?:\/|$)|(?:rpc|rest)\/auth(?:\/|$))/u.test(path)) return "auth";
  if (/^\/api\/mcp(?:\/|$)/u.test(path)) return "mcp";
  if (
    /^\/api\/(?:rpc\/library\/(?:upload|fileUpload|import)|rest\/library\/(?:uploads|files\/upload|imports|import-workflows))/u.test(
      path,
    )
  )
    return "upload";
  return "api";
}

function clientKey(request: FastifyRequest, vercel: boolean) {
  // Vercel overwrites its platform-owned header. Untrusted X-Forwarded-For is never used.
  const forwarded = request.headers["x-vercel-forwarded-for"];
  const ip =
    vercel && typeof forwarded === "string" && isIP(forwarded) !== 0 ? forwarded : request.ip;
  return isIP(ip) !== 0 ? ip.toLowerCase() : "unknown";
}

/** Additional shared ingress protection; existing Better Auth DB, permission and owner guards remain unchanged. */
export function registerApplicationRateLimit(
  server: FastifyInstance,
  limiter: Pick<DistributedRateLimiter, "consume"> | undefined,
  vercel: boolean,
) {
  if (!limiter) return;
  server.addHook("onRequest", async (request, reply) => {
    const scope = requestRateLimitScope(request.url, request.method);
    if (!scope) return;
    try {
      const result = await limiter.consume(
        `http:${scope}:${clientKey(request, vercel)}`,
        policies[scope],
      );
      if (result.allowed) return;
      await reply
        .code(429)
        .header("retry-after", result.retryAfterSeconds)
        .header("cache-control", "no-store")
        .send(failed("Too many requests; retry after the cooldown.", { code: "RATE_LIMITED" }));
    } catch {
      // Never allow an unavailable configured store to silently remove request limits.
      await reply
        .code(503)
        .header("retry-after", 10)
        .header("cache-control", "no-store")
        .send(
          failed("Request rate protection temporarily unavailable. Retry shortly.", {
            code: "RATE_LIMIT_STORE_UNAVAILABLE",
          }),
        );
    }
  });
}
