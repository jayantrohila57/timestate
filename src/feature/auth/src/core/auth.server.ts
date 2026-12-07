import {
  authAccount,
  authSession,
  authUser,
  authVerification,
  type Db,
} from "@timestate/packages-db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import type { CreateTimestateAuthOptions } from "../types/auth.types.js";
import { BETTER_AUTH_DEFAULT_ROLE } from "./auth.roles.js";

export type CreateTimestateAuthParams = CreateTimestateAuthOptions & {
  readonly db: Db;
};

/** Shared Better Auth instance for HTTP hosts (Node or framework adapters). */
export function createTimestateAuth(params: CreateTimestateAuthParams) {
  const { db, secret, baseURL, trustedOrigins } = params;

  return betterAuth({
    secret,
    baseURL,
    trustedOrigins: trustedOrigins ? [...trustedOrigins] : undefined,
    emailAndPassword: {
      enabled: true,
    },
    plugins: [
      admin({
        defaultRole: BETTER_AUTH_DEFAULT_ROLE,
        adminRoles: ["admin"],
      }),
    ],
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
