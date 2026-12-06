export type CreateTimestateAuthOptions = {
  readonly secret: string;
  readonly baseURL: string;
  readonly trustedOrigins?: readonly string[];
  /** Enables `nextCookies()` (must be last plugin). Use for `@timestate/web` only. */
  readonly enableNextCookies?: boolean;
};
