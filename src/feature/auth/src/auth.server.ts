import {
  authAccount,
  authSession,
  authUser,
  authVerification,
  type Db,
} from "@timestate/packages-db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { BETTER_AUTH_DEFAULT_ROLE } from "./auth.roles.js";
import type { CreateTimestateAuthOptions } from "./auth.types.js";

export type CreateTimestateAuthParams = CreateTimestateAuthOptions & {
  readonly db: Db;
};

/**
 * Shared Better Auth instance for Node Web today and Next.js later.
 */
export function createTimestateAuth(params: CreateTimestateAuthParams) {
  const { db, secret, baseURL, trustedOrigins, enableNextCookies = false } = params;

  const plugins = [
    admin({
      defaultRole: BETTER_AUTH_DEFAULT_ROLE,
      adminRoles: ["admin"],
    }),
    ...(enableNextCookies ? [nextCookies()] : []),
  ];

  return betterAuth({
    secret,
    baseURL,
    trustedOrigins: trustedOrigins ? [...trustedOrigins] : undefined,
    emailAndPassword: {
      enabled: true,
    },
    plugins,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: authUser,
        session: authSession,
        account: authAccount,
        verification: authVerification,
      },
    }),
  });
}

export type TimestateAuth = ReturnType<typeof createTimestateAuth>;
