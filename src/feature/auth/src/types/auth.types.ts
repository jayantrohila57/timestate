export type CreateTimestateAuthOptions = {
  readonly secret: string;
  readonly baseURL: string;
  readonly trustedOrigins?: readonly string[];
  readonly google?: { clientId: string; clientSecret: string };
  readonly github?: { clientId: string; clientSecret: string };
  readonly sendMagicLink?: (data: { email: string; url: string }) => Promise<void>;
  /** Explicit, test-only compatibility for synthetic fixtures. Never enabled by production runtime. */
  readonly passwordTestMode?: boolean;
};
