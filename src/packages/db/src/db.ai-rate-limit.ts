/** A store-independent, conservative admission policy for shared outbound cloud calls.
 * The Neon ledger adapter reads a consistent snapshot under a transaction lock.
 * A future Redis adapter can use the same policy, with atomic reservation/release.
 */
export type RateLimitPolicy = {
  minStartIntervalMs: number;
  maxConcurrent: number;
  staleCallMs: number;
  cooldownMs: number;
};
export type RateLimitSnapshot = {
  lastStartAgeMs: number | null;
  active: number;
  lastRejectionAgeMs: number | null;
  retryNotBeforeDelayMs: number | null;
};
export const defaultCloudRateLimit: RateLimitPolicy = {
  minStartIntervalMs: 6_000,
  maxConcurrent: 2,
  staleCallMs: 135_000,
  cooldownMs: 60_000,
};
export function rateLimitWaitMs(snapshot: RateLimitSnapshot, policy = defaultCloudRateLimit) {
  const pacing =
    snapshot.lastStartAgeMs === null
      ? 0
      : Math.max(0, policy.minStartIntervalMs - snapshot.lastStartAgeMs);
  const cooldown =
    snapshot.lastRejectionAgeMs === null
      ? 0
      : Math.max(0, policy.cooldownMs - snapshot.lastRejectionAgeMs);
  return Math.max(
    snapshot.retryNotBeforeDelayMs ?? 0,
    pacing,
    cooldown,
    snapshot.active >= policy.maxConcurrent ? policy.minStartIntervalMs : 0,
  );
}
