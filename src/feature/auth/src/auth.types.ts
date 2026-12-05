export type CreateTimestateAuthOptions = {
  readonly secret: string;
  readonly baseURL: string;
  readonly trustedOrigins?: readonly string[];
};
