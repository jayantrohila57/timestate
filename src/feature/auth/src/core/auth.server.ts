import type { CreateTimestateAuthOptions } from "../types/auth.types.js";

import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, jwt } from "better-auth/plugins";

import {
  authAccount,
  authSession,
  authUser,
  authVerification,
  type Db,
  jwks,
  oauthAccessToken,
  oauthClient,
  oauthClientAssertion,
  oauthClientResource,
  oauthConsent,
  oauthRefreshToken,
  oauthResource,
} from "@timestate/packages-db";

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
    disabledPaths: ["/token"],
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        resource: new URL("/api/mcp", baseURL).href,
        loginPage: "/mcp-auth/login",
        consentPage: "/mcp-auth/consent",
        scopes: ["mcp:read", "mcp:write", "mcp:admin"],
        grantTypes: ["authorization_code"],
        allowDynamicClientRegistration: false,
        allowUnauthenticatedClientRegistration: false,
        refreshTokenReuseInterval: 0,
        accessTokenExpiresIn: 300,
        clientPrivileges: ({ user }) =>
          typeof user?.["role"] === "string" &&
          user["role"]
            .split(",")
            .map((s) => s.trim())
            .includes("admin"),
      }),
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
        jwks,
        oauthClient,
        oauthResource,
        oauthClientResource,
        oauthRefreshToken,
        oauthAccessToken,
        oauthConsent,
        oauthClientAssertion,
      },
    }),
  });
}

export type TimestateAuth = ReturnType<typeof createTimestateAuth>;
