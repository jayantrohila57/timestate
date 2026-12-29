import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";

import { registerApplicationRateLimit, requestRateLimitScope } from "./server.rate-limit.js";

describe("shared application rate limiting", () => {
  it("categorizes canonical and compatibility routes, never query strings", () => {
    expect(requestRateLimitScope("/api/auth/callback/google?code=secret", "GET")).toBe("auth");
    expect(requestRateLimitScope("/api/rpc/auth/signIn", "POST")).toBe("auth");
    expect(requestRateLimitScope("/api/rest/library/imports/a/process", "POST")).toBe("upload");
    expect(requestRateLimitScope("/api/rpc/library/importProcess", "POST")).toBe("upload");
    expect(requestRateLimitScope("/api/rpc/privateFiles/importProcess", "POST")).toBe("upload");
    expect(requestRateLimitScope("/api/rest/uploads/a/chunks", "POST")).toBe("upload");
    expect(requestRateLimitScope("/api/mcp", "POST")).toBe("mcp");
    expect(requestRateLimitScope("/mcp-auth/consent", "POST")).toBe("mcp");
    expect(requestRateLimitScope("/api/rest/notifications/stream", "GET")).toBe("api");
    expect(requestRateLimitScope("/api/rest/health/db/ok", "GET")).toBeUndefined();
    expect(requestRateLimitScope("/api/rest/health/session/whoami", "GET")).toBe("api");
    expect(requestRateLimitScope("/api/rpc/library/uploadStage", "OPTIONS")).toBeUndefined();
  });

  it("applies the guard before payload handling and preserves downstream authorization", async () => {
    const app = Fastify();
    const consume = vi
      .fn()
      .mockResolvedValueOnce({ allowed: false, remaining: 0, retryAfterSeconds: 8 })
      .mockResolvedValueOnce({ allowed: true, remaining: 1, retryAfterSeconds: 8 })
      .mockRejectedValueOnce(new Error("internal secret"));
    registerApplicationRateLimit(app, { consume }, false);
    const handler = vi.fn(async (_request, reply) => reply.code(401).send({ unauthorized: true }));
    app.post("/api/rest/library/imports", handler);
    try {
      const denied = await app.inject({
        method: "POST",
        url: "/api/rest/library/imports",
        payload: "invalid json",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "192.0.2.10",
          "x-vercel-forwarded-for": "192.0.2.11",
        },
      });
      expect(denied.statusCode).toBe(429);
      expect(denied.headers["retry-after"]).toBe("8");
      expect(handler).not.toHaveBeenCalled();
      expect(consume.mock.calls[0]?.[0]).toBe("http:upload:127.0.0.1");
      const permitted = await app.inject({
        method: "POST",
        url: "/api/rest/library/imports",
        payload: {},
      });
      expect(permitted.statusCode).toBe(401);
      expect(handler).toHaveBeenCalledTimes(1);
      const unavailable = await app.inject({
        method: "POST",
        url: "/api/rest/library/imports",
        payload: {},
      });
      expect(unavailable.statusCode).toBe(503);
      expect(unavailable.body).not.toContain("internal secret");
      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      await app.close();
    }
  });

  it("honors only the platform-owned valid client IP on Vercel", async () => {
    const app = Fastify();
    const consume = vi
      .fn()
      .mockResolvedValue({ allowed: true, remaining: 5, retryAfterSeconds: 1 });
    registerApplicationRateLimit(app, { consume }, true);
    app.get("/api/rest/notifications", async () => ({ ok: true }));
    try {
      await app.inject({
        url: "/api/rest/notifications",
        headers: { "x-vercel-forwarded-for": "192.0.2.50", "x-forwarded-for": "192.0.2.99" },
      });
      expect(consume.mock.calls[0]?.[0]).toBe("http:api:192.0.2.50");
      await app.inject({
        url: "/api/rest/notifications",
        headers: { "x-vercel-forwarded-for": "192.0.2.50, 192.0.2.99" },
      });
      expect(consume.mock.calls[1]?.[0]).toBe("http:api:127.0.0.1");
    } finally {
      await app.close();
    }
  });
});
