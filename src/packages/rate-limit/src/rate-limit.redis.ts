import { createHmac, randomUUID } from "node:crypto";

export type RateLimitAdmission =
  | { admitted: false; retryAfterSeconds: number }
  | {
      admitted: true;
      release: (retryAfterSeconds?: number) => Promise<void>;
    };
export type FixedWindowPolicy = { limit: number; windowMs: number };
export type FixedWindowDecision = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};
export type DistributedRateLimiter = {
  consume: (
    key: string,
    policy: FixedWindowPolicy,
    signal?: AbortSignal,
  ) => Promise<FixedWindowDecision>;
  acquire: (
    key: string,
    policy: { intervalMs: number; maxConcurrent: number; leaseMs: number },
    signal?: AbortSignal,
  ) => Promise<RateLimitAdmission>;
};
const consumeScript = `
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local current = tonumber(redis.call('GET',KEYS[1]) or '0')
if current > 0 and redis.call('PTTL',KEYS[1]) < 0 then redis.call('PEXPIRE',KEYS[1],window) end
if current >= limit then return {0, 0, math.max(1,redis.call('PTTL',KEYS[1]))} end
current = redis.call('INCR',KEYS[1])
if current == 1 or redis.call('PTTL',KEYS[1]) < 0 then redis.call('PEXPIRE',KEYS[1],window) end
return {1, limit-current, math.max(1,redis.call('PTTL',KEYS[1]))}
`;
const admitScript = `
local nowParts = redis.call('TIME')
local now = tonumber(nowParts[1])*1000 + math.floor(tonumber(nowParts[2])/1000)
local interval = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local lease = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now)
local wait = math.max(0, redis.call('PTTL',KEYS[1]), redis.call('PTTL',KEYS[3]))
if redis.call('ZCARD',KEYS[2]) >= limit then wait = math.max(wait,interval) end
if wait > 0 then return wait end
redis.call('SET', KEYS[1], '1', 'PX', interval)
redis.call('ZADD', KEYS[2], now + lease, ARGV[4])
redis.call('PEXPIRE', KEYS[2], lease)
return 0
`;
const releaseScript = `
redis.call('ZREM', KEYS[2], ARGV[1])
local cooldown = tonumber(ARGV[2])
if cooldown > 0 and redis.call('PTTL',KEYS[3]) < cooldown then
  redis.call('SET',KEYS[3],'1','PX',cooldown)
end
return 0
`;

/** Generic atomic REST-backed, distributed admission. No document data or user identity enters Redis. */
export function createRedisRateLimiter(url: string, token: string): DistributedRateLimiter {
  const parsed = new URL(url);
  if (
    parsed.protocol !== "https:" ||
    !parsed.hostname.endsWith(".upstash.io") ||
    parsed.username ||
    parsed.password ||
    parsed.port ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash ||
    !token
  )
    throw new Error("RATE_LIMIT_STORE_UNAVAILABLE");
  const endpoint = parsed.origin;
  async function evalScript(
    script: string,
    keys: string[],
    args: Array<string | number>,
    signal?: AbortSignal,
  ) {
    try {
      const timeout = AbortSignal.timeout(3000);
      const response = await fetch(endpoint, {
        method: "POST",
        redirect: "error",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify(["EVAL", script, keys.length, ...keys, ...args.map(String)]),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!response.ok) throw new Error();
      const body = (await response.json()) as { result?: unknown };
      return body.result;
    } catch {
      throw new Error("RATE_LIMIT_STORE_UNAVAILABLE");
    }
  }
  // HMAC hides low-entropy subjects such as IPs, with distinct namespaces per limiter kind.
  const namespace = (key: string) => {
    if (!key || key.length > 1000) throw new Error("INVALID_RATE_LIMIT_KEY");
    return `timestate:rate:v1:{${createHmac("sha256", token).update(key).digest("hex")}}`;
  };
  const resultNumber = (result: unknown) => {
    if (typeof result !== "number" || !Number.isFinite(result) || result < 0)
      throw new Error("RATE_LIMIT_STORE_UNAVAILABLE");
    return result;
  };
  return {
    async consume(key, policy, signal) {
      if (
        !Number.isSafeInteger(policy.limit) ||
        policy.limit < 1 ||
        policy.limit > 1000000 ||
        !Number.isSafeInteger(policy.windowMs) ||
        policy.windowMs < 1000 ||
        policy.windowMs > 3600000
      )
        throw new Error("INVALID_RATE_LIMIT_POLICY");
      const result = await evalScript(
        consumeScript,
        [`${namespace(key)}:window`],
        [policy.limit, policy.windowMs],
        signal,
      );
      if (!Array.isArray(result) || result.length !== 3 || (result[0] !== 0 && result[0] !== 1))
        throw new Error("RATE_LIMIT_STORE_UNAVAILABLE");
      return {
        allowed: result[0] === 1,
        remaining: resultNumber(result[1]),
        retryAfterSeconds: Math.max(1, Math.ceil(resultNumber(result[2]) / 1000)),
      };
    },
    async acquire(key, policy, signal) {
      if (
        !Number.isSafeInteger(policy.intervalMs) ||
        policy.intervalMs < 1 ||
        policy.intervalMs > 3_600_000 ||
        !Number.isSafeInteger(policy.maxConcurrent) ||
        policy.maxConcurrent < 1 ||
        policy.maxConcurrent > 1000 ||
        !Number.isSafeInteger(policy.leaseMs) ||
        policy.leaseMs < policy.intervalMs ||
        policy.leaseMs > 3_600_000
      )
        throw new Error("INVALID_RATE_LIMIT_POLICY");
      const prefix = namespace(key);
      const keys = [`${prefix}:pace`, `${prefix}:active`, `${prefix}:cooldown`];
      const lease = randomUUID();
      const wait = resultNumber(
        await evalScript(
          admitScript,
          keys,
          [policy.intervalMs, policy.maxConcurrent, policy.leaseMs, lease],
          signal,
        ),
      );
      if (wait > 0)
        return {
          admitted: false,
          retryAfterSeconds: Math.max(1, Math.min(3600, Math.ceil(wait / 1000))),
        };
      return {
        admitted: true,
        release: async (retryAfterSeconds = 0) => {
          resultNumber(
            await evalScript(releaseScript, keys, [
              lease,
              Math.max(0, Math.min(3600, retryAfterSeconds)) * 1000,
            ]),
          );
        },
      };
    },
  };
}

/** Absence of both credentials leaves the caller's existing policy active. Partial/malformed configuration fails closed. */
export function configuredRedisRateLimiter(env?: unknown): DistributedRateLimiter | undefined {
  const config = typeof env === "object" && env !== null ? (env as Record<string, unknown>) : {};
  const url = config["UPSTASH_REDIS_REST_URL"];
  const token = config["UPSTASH_REDIS_REST_TOKEN"];
  if (!(url || token)) return undefined;
  if (typeof url !== "string" || typeof token !== "string")
    throw new Error("RATE_LIMIT_STORE_UNAVAILABLE");
  return createRedisRateLimiter(url, token);
}
