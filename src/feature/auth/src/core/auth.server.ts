import type { CreateTimestateAuthOptions } from "../types/auth.types.js";

import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, jwt, magicLink } from "better-auth/plugins";
import { eq } from "drizzle-orm";

import {
  authAccount,
  authRateLimit,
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

import { alphaAccountAllowed } from "./auth.alpha.js";
import { BETTER_AUTH_DEFAULT_ROLE } from "./auth.roles.js";

export type CreateTimestateAuthParams = CreateTimestateAuthOptions & {
  readonly db: Db;
};

/** Shared Better Auth instance for HTTP hosts (Node or framework adapters). */
export function createTimestateAuth(params: CreateTimestateAuthParams) {
  const { db, secret, baseURL, trustedOrigins } = params;

  const passwordEnabled = params.passwordTestMode === true && process.env["NODE_ENV"] === "test";
  return betterAuth({
    secret,
    baseURL,
    trustedOrigins: trustedOrigins ? [...trustedOrigins] : undefined,
    emailAndPassword: { enabled: passwordEnabled },
    rateLimit: {
      enabled: process.env["NODE_ENV"] === "production",
      storage: "database",
      modelName: "rateLimit",
      window: 60,
      max: 100,
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) =>
            alphaAccountAllowed(params.alphaTestEmail, user.email, user.emailVerified),
        },
      },
      session: {
        create: {
          before: async (session) => {
            if (!params.alphaTestEmail) return;
            const [user] = await db
              .select({ email: authUser.email, verified: authUser.emailVerified })
              .from(authUser)
              .where(eq(authUser.id, session.userId))
              .limit(1);
            return Boolean(
              user && alphaAccountAllowed(params.alphaTestEmail, user.email, user.verified),
            );
          },
          after: async (session) => {
            try {
              await params.onSessionCreated?.(session.userId);
            } catch {
              process.stderr.write("[auth] Session activity unavailable\n");
            }
          },
        },
      },
    },
    socialProviders: {
      ...(params.google ? { google: { ...params.google, prompt: "select_account" as const } } : {}),
      ...(params.github ? { github: params.github } : {}),
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        // Existing accounts link only after an authenticated, explicit authorization.
        disableImplicitLinking: true,
        allowDifferentEmails: false,
        requireLocalEmailVerified: true,
      },
    },
    logger: {
      level: "error",
      log: (level) => {
        if (level === "error") process.stderr.write("[auth] Authentication request failed\n");
      },
    },
    disabledPaths: [
      "/token",
      ...(!passwordEnabled
        ? [
            "/sign-in/email",
            "/sign-up/email",
            "/change-password",
            "/set-password",
            "/request-password-reset",
            "/reset-password",
          ]
        : []),
    ],
    plugins: [
      magicLink({
        expiresIn: 600,
        storeToken: "hashed",
        rateLimit: { window: 60, max: 3 },
        sendMagicLink: async ({ email, url }) => {
          // Return the same success response without sending mail to an unapproved recipient.
          if (!alphaAccountAllowed(params.alphaTestEmail, email, true)) return;
          if (!params.sendMagicLink) throw new Error("EMAIL_DELIVERY_UNAVAILABLE");
          await params.sendMagicLink({ email, url });
        },
      }),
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
        rateLimit: authRateLimit,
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
