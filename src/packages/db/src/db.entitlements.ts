/** Separate policy from usage/preferences. Future plan resolution can replace this default without changing ledgers. */
export function resolveUserEntitlements(_ownerId: string): {
  storageBytes: number;
  aiTokens: number;
} {
  return { storageBytes: 2_000_000_000, aiTokens: 2_000_000 };
}
