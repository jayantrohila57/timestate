import type { FastifyInstance } from "./fastify.types.js";

const allowedRequestHeaders = [
  "content-type",
  "accept",
  "accept-language",
  "cookie",
  "origin",
  "timestate-locale",
  "timestate-currency",
  "timestate-timezone",
  "timestate-hour12",
  "timestate-date-style",
  "timestate-number-grouping",
  "timestate-currency-display",
].join(", ");

export type RegisterTimestateBrowserCorsOptions = {
  readonly allowedOrigins: readonly string[];
};

/** Reflect configured SPA origins for credentialed browser API calls. */
export function registerTimestateBrowserCors(
  server: FastifyInstance,
  options: RegisterTimestateBrowserCorsOptions,
): void {
  const allowed = new Set(options.allowedOrigins.map((origin) => new URL(origin).origin));

  server.addHook("onRequest", async (request, reply) => {
    // The API serves authenticated personal records; responses must never be shared by a CDN.
    reply.header("Cache-Control", "no-store");
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("Referrer-Policy", "no-referrer");
    reply.header("X-Frame-Options", "DENY");
    const origin = request.headers.origin;
    if (origin !== undefined && !allowed.has(origin) && !["GET", "HEAD"].includes(request.method)) {
      await reply.code(403).send({
        status: "failed",
        message: "Request origin rejected.",
        data: null,
        error: { code: "ORIGIN_REJECTED" },
      });
      return;
    }
    if (origin !== undefined && allowed.has(origin)) {
      reply.header("Access-Control-Allow-Origin", origin);
      reply.header("Access-Control-Allow-Credentials", "true");
      reply.header("Vary", "Origin");
    }

    if (request.method === "OPTIONS") {
      reply.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
      reply.header("Access-Control-Allow-Headers", allowedRequestHeaders);
      reply.header("Access-Control-Max-Age", "86400");
      await reply.code(204).send();
    }
  });
}
