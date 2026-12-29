import { afterEach, describe, expect, it, vi } from "vitest";

import { configuredRedisRateLimiter, createRedisRateLimiter } from "./rate-limit.redis.js";

const policy = { intervalMs: 6000, maxConcurrent: 2, leaseMs: 135000 };
afterEach(() => vi.unstubAllGlobals());
describe("shared Redis rate limiter", () => {
  it("supports absent configuration without silently bypassing broken configuration", () => {
    expect(configuredRedisRateLimiter({})).toBeUndefined();
    expect(() =>
      configuredRedisRateLimiter({ UPSTASH_REDIS_REST_URL: "https://host.upstash.io" }),
    ).toThrow("RATE_LIMIT_STORE_UNAVAILABLE");
    expect(() => createRedisRateLimiter("https://evil.test", "synthetic")).toThrow(
      "RATE_LIMIT_STORE_UNAVAILABLE",
    );
  });
  it("makes opaque atomic requests, releases and honours provider cooldown", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ result: 0 }))
      .mockResolvedValueOnce(Response.json({ result: 0 }))
      .mockResolvedValueOnce(Response.json({ result: 120000 }));
    vi.stubGlobal("fetch", fetch);
    const store = createRedisRateLimiter("https://host.upstash.io", "synthetic");
    const admitted = await store.acquire("ai:gateway:example", policy);
    expect(admitted.admitted).toBe(true);
    if (!admitted.admitted) throw new Error("Expected lease");
    await admitted.release(120);
    expect(await store.acquire("ai:gateway:example", policy)).toEqual({
      admitted: false,
      retryAfterSeconds: 120,
    });
    const first = JSON.parse(fetch.mock.calls[0]?.[1].body);
    const release = JSON.parse(fetch.mock.calls[1]?.[1].body);
    expect(first[0]).toBe("EVAL");
    expect(first.slice(3, 6)).toEqual(release.slice(3, 6));
    expect(first[9]).toBe(release[6]);
    expect(release[7]).toBe("120000");
    expect(JSON.stringify(first)).not.toContain("ai:gateway:example");
  });
  it("consumes a bounded, same-scope fixed window without exposing the IP", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ result: [1, 1, 60000] }))
      .mockResolvedValueOnce(Response.json({ result: [0, 0, 20000] }))
      .mockResolvedValueOnce(Response.json({ result: [1, 1, 60000] }));
    vi.stubGlobal("fetch", fetch);
    const store = createRedisRateLimiter("https://host.upstash.io", "synthetic");
    const policy = { limit: 2, windowMs: 60_000 };
    expect(await store.consume("http:auth:192.0.2.1", policy)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 60,
    });
    expect(await store.consume("http:auth:192.0.2.1", policy)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 20,
    });
    await store.consume("http:api:192.0.2.1", policy);
    const keys = fetch.mock.calls.map((call) => JSON.parse(call[1].body)[3]);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[0]).not.toBe(keys[2]);
    expect(keys[0]).not.toContain("192.0.2.1");
    await expect(
      store.consume("http:auth:192.0.2.1", { limit: 0, windowMs: 60000 }),
    ).rejects.toThrow("INVALID_RATE_LIMIT_POLICY");
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it("fails closed and does not expose response bodies", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("sensitive error", { status: 503 })),
    );
    const store = createRedisRateLimiter("https://host.upstash.io", "synthetic");
    await expect(store.acquire("api", policy)).rejects.toThrow("RATE_LIMIT_STORE_UNAVAILABLE");
  });
});
