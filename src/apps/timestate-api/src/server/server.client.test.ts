import type { ApiHostRuntime } from "@timestate/feature/api-host";
import type { TimestateApiRuntime } from "@/runtime/runtime.types";

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin, magicLink } from "better-auth/plugins";
import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";

import { attachAppEventsServices } from "@/runtime/runtime.events";
import { attachAppPolicyServices } from "@/runtime/runtime.policy";
import { createServer } from "@/server/server.client";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function testRuntime(): TimestateApiRuntime {
  const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
  const logger = createLogger({ name: "timestate-api-test", level: "warn" });
  const base: ApiHostRuntime = {
    env,
    logger,
    database: {} as never,
    s3: { destroy: vi.fn() } as never,
    objectStorage: { bucket: "test", ensureBucket: vi.fn() } as never,
    ollama: {} as never,
    auth: { api: { getSession: vi.fn().mockResolvedValue(null) } } as ApiHostRuntime["auth"],
    addShutdownHook: vi.fn(),
  };

  return attachAppEventsServices(attachAppPolicyServices(base));
}

describe("createServer", () => {
  it("returns 404 at the root", async () => {
    const server = createServer(testRuntime());

    const root = await server.inject({ method: "GET", url: "/" });
    expect(root.statusCode).toBe(404);

    await server.close();
  });

  it("requires authentication before streaming a private file", async () => {
    const server = createServer(testRuntime());
    try {
      const response = await server.inject({
        method: "GET",
        url: "/api/files/550e8400-e29b-41d4-a716-446655440000/content",
      });
      expect(response.statusCode).toBe(401);
      expect(response.headers["cache-control"]).toContain("no-store");
      expect(response.json()).toMatchObject({ status: "failed", data: null });
    } finally {
      await server.close();
    }
  });
  it("requires authentication for connected accounts and authorized MCP applications", async () => {
    const server = createServer(testRuntime());
    try {
      for (const url of [
        "/api/rest/auth/connected-accounts",
        "/api/rest/auth/device-authorizations",
        "/api/rest/auth/mcp-overview",
        "/api/rest/auth/account-details-export",
        "/api/rest/auth/browser-access",
        "/api/rest/auth/account-deletion",
      ]) {
        const response = await server.inject({ method: "GET", url });
        expect(response.statusCode).toBe(401);
        expect(response.json()).toMatchObject({
          status: "failed",
          data: null,
          error: { code: "UNAUTHORIZED" },
        });
      }
      const revoke = await server.inject({
        method: "DELETE",
        url: "/api/rest/auth/device-authorizations/synthetic-consent",
      });
      expect(revoke.statusCode).toBe(401);
      expect(revoke.json()).toMatchObject({ status: "failed", error: { code: "UNAUTHORIZED" } });
    } finally {
      await server.close();
    }
  });
  it("reads only the signed-in owner security records and never returns external credentials", async () => {
    const runtime = testRuntime();
    const date = new Date("2026-12-29T00:00:00.000Z");
    const where = vi.fn();
    const select = vi.fn((fields: Record<string, unknown>) => {
      const rows =
        "provider" in fields
          ? [{ provider: "google", createdAt: date, updatedAt: date }]
          : [
              {
                id: "synthetic-consent",
                name: "Test MCP",
                clientDisabled: false,
                resourceDisabled: false,
                registrationId: "registered",
                resourceId: "resource",
                clientScopes: ["mcp:read"],
                resourceScopes: ["mcp:read"],
                scopes: ["mcp:read"],
                createdAt: date,
                updatedAt: date,
              },
            ];
      const chain = Object.assign(Promise.resolve(rows), {
        from: vi.fn(),
        innerJoin: vi.fn(),
        leftJoin: vi.fn(),
        where,
        orderBy: vi.fn(),
      });
      for (const method of [
        chain.from,
        chain.innerJoin,
        chain.leftJoin,
        chain.where,
        chain.orderBy,
      ])
        method.mockReturnValue(chain);
      return chain;
    });
    const server = createServer({
      ...runtime,
      database: { db: { select } } as never,
      auth: {
        api: {
          getSession: vi.fn().mockResolvedValue({ user: { id: "synthetic-owner", role: "user" } }),
        },
      } as ApiHostRuntime["auth"],
    });
    try {
      const accounts = await server.inject({
        method: "GET",
        url: "/api/rest/auth/connected-accounts",
      });
      expect(accounts.statusCode).toBe(200);
      expect(accounts.json().data).toEqual([
        { provider: "google", connectedAt: date.toISOString(), updatedAt: date.toISOString() },
      ]);
      const grants = await server.inject({
        method: "GET",
        url: "/api/rest/auth/device-authorizations",
      });
      expect(grants.statusCode).toBe(200);
      expect(grants.json().data).toEqual([
        {
          id: "synthetic-consent",
          name: "Test MCP",
          status: "approved",
          scopes: ["mcp:read"],
          createdAt: date.toISOString(),
          updatedAt: date.toISOString(),
          lastUsedAt: null,
          expiresAt: null,
        },
      ]);
      const overview = await server.inject({ method: "GET", url: "/api/rest/auth/mcp-overview" });
      expect(overview.statusCode).toBe(200);
      const base = new URL(runtime.env.BETTER_AUTH_URL);
      expect(overview.json().data).toEqual({
        endpoint: new URL("/api/mcp", base).href,
        available: true,
        scopes: ["mcp:read", "mcp:write", "mcp:admin"],
        mode: "local-only",
      });
      expect(where.mock.calls).toHaveLength(2);
      for (const [predicate] of where.mock.calls)
        expect(new PgDialect().sqlToQuery(predicate).params[0]).toBe("synthetic-owner");
    } finally {
      await server.close();
    }
  });
  it("serves Scalar and a spec matching the mounted REST routes", async () => {
    const server = createServer(testRuntime());

    try {
      const docs = await server.inject({ method: "GET", url: "/api/rest/docs" });
      expect(docs.statusCode, docs.statusCode === 200 ? undefined : docs.body).toBe(200);
      expect(docs.headers["content-type"]).toContain("text/html");
      expect(docs.body).toContain("Scalar.createApiReference");
      expect(docs.body).toContain("Test Request");

      const response = await server.inject({ method: "GET", url: "/api/rest/openapi.json" });
      expect(response.statusCode).toBe(200);
      const spec = response.json();
      expect(spec.openapi).toBe("3.1.0");
      expect(spec.servers).toEqual([{ url: "/api/rest" }]);
      expect(spec.info.description).toContain("error.code");
      for (const path of Object.values<Record<string, { summary: string; description: string }>>(
        spec.paths,
      )) {
        for (const operation of Object.values(path)) {
          expect(operation.summary).toBeTruthy();
          expect(operation.description).toBeTruthy();
        }
      }
      expect(spec.paths["/health/db/ok"].get.description).toContain("DB_PING_FAILED");
      expect(spec.paths["/auth/session"].get.description).toContain("data.roles");
      expect(spec.paths["/auth/sign-in"].get).toBeUndefined();
      expect(spec.paths["/auth/connected-accounts"].get).toBeDefined();
      expect(spec.paths["/auth/device-authorizations"].get).toBeDefined();
      expect(spec.paths["/auth/mcp-overview"].get).toBeDefined();
      expect(spec.paths["/auth/account-details-export"].get).toBeDefined();
      expect(spec.paths["/auth/browser-access"].get).toBeDefined();
      expect(spec.paths["/auth/account-deletion"].get).toBeDefined();
      expect(spec.paths["/auth/account-deletion"].post).toBeDefined();
      expect(spec.paths["/auth/account-deletion/{id}"].delete).toBeDefined();
      expect(spec.paths["/auth/connected-accounts/link"].post).toBeDefined();
      expect(spec.paths["/auth/connected-accounts/{provider}"].delete).toBeDefined();
      expect(spec.paths["/auth/device-authorizations/{id}"].delete).toBeDefined();
      const signInResponses = spec.paths["/auth/sign-in"].post.responses;
      expect(Object.keys(signInResponses)).toEqual(["200", "400", "401", "429", "500", "503"]);
      expect(
        signInResponses["401"].content["application/json"].examples.rejected.value,
      ).toMatchObject({ status: "failed", error: { code: "AUTH_REJECTED" } });
      expect(spec.paths["/auth/sign-up"].post.responses["201"]).toBeDefined();
      expect(spec.paths["/banks"]).toBeUndefined();
      expect(spec.paths["/library/folders"].post).toBeDefined();
      expect(spec.paths["/folders"]).toBeUndefined();
      expect(spec.paths["/health/db/ok"].get.responses["503"]).toBeDefined();
      const healthExamples =
        spec.paths["/health/db/summary"].get.responses["200"].content["application/json"].examples;
      expect(healthExamples.unreachable.value).toMatchObject({
        status: "success",
        data: { ok: false, component: "db" },
      });
      expect(
        spec.paths["/auth/sign-in"].post.requestBody.content["application/json"].schema,
      ).toMatchObject({
        type: "object",
        required: ["email", "password"],
        properties: { email: { format: "email" }, password: { type: "string" } },
      });

      const health = await server.inject({ method: "GET", url: "/api/rest/health/session/whoami" });
      expect(health.statusCode).toBe(200);
      expect(health.json()).toMatchObject({
        status: "success",
        data: { authenticated: false, userId: null, roles: [] },
      });

      const unmatched = await server.inject({ method: "GET", url: "/api/rest/auth/sign-in" });
      expect(unmatched.statusCode).toBe(404);
      expect(unmatched.json()).toMatchObject({ error: { code: "NOT_FOUND" } });

      const unavailable = await server.inject({ method: "GET", url: "/api/rest/health/db/ok" });
      expect(unavailable.statusCode).toBe(503);
      expect(unavailable.json()).toMatchObject({ error: { code: "DB_PING_FAILED" } });

      const summary = await server.inject({ method: "GET", url: "/api/rest/health/db/summary" });
      expect(summary.statusCode).toBe(200);
      expect(summary.json()).toMatchObject({ data: { ok: false, component: "db" } });
    } finally {
      await server.close();
    }
  });
});

describe("Better Auth over oRPC", () => {
  it("issues a cookie, resolves the same session in RPC, and revokes it on sign-out", async () => {
    const runtime = testRuntime();
    const origin = "http://localhost:4001";
    const webOrigin = "http://localhost:4000";
    const auth = betterAuth({
      baseURL: origin,
      secret: runtime.env.BETTER_AUTH_SECRET,
      database: memoryAdapter({ user: [], account: [], session: [], verification: [] }),
      emailAndPassword: { enabled: true },
      plugins: [admin()],
    });
    const server = createServer({
      ...runtime,
      env: { ...runtime.env, BETTER_AUTH_URL: origin, TIMESTATE_WEB_ORIGIN: webOrigin },
      auth,
    });

    const credentials = { email: "rpc-auth@example.test", password: "test password 123" };
    function post(path: string, body: object, cookie?: string, requestOrigin = origin) {
      return server.inject({
        method: "POST",
        url: `/api/rpc/${path}`,
        headers: { origin: requestOrigin, ...(cookie === undefined ? {} : { cookie }) },
        payload: { json: { body } },
      });
    }

    try {
      const rejected = await post(
        "auth/signUp",
        { ...credentials, name: "RPC User" },
        undefined,
        "https://untrusted.example",
      );
      expect(rejected.statusCode).toBe(403);
      expect(rejected.json().error?.code).toBe("ORIGIN_REJECTED");
      expect(rejected.headers["set-cookie"]).toBeUndefined();

      const fromWeb = await post(
        "auth/signUp",
        { ...credentials, email: "web-auth@example.test", name: "Web User" },
        undefined,
        webOrigin,
      );
      expect(fromWeb.json().json.status).toBe("success");

      const signup = await post("auth/signUp", { ...credentials, name: "RPC User" });
      expect(signup.statusCode).toBe(200);
      expect(signup.json().json).toMatchObject({ status: "success", data: null, error: null });
      expect(signup.cookies.some((cookie) => cookie.name.endsWith(".session_token"))).toBe(true);

      const invalid = await post("auth/signIn", { ...credentials, password: "wrong password" });
      expect(invalid.json().json.error?.code).toBe("AUTH_REJECTED");
      expect(invalid.headers["set-cookie"]).toBeUndefined();

      const signin = await post("auth/signIn", credentials);
      expect(signin.json().json).toMatchObject({ status: "success", data: null });
      const sessionToken = signin.cookies.find((cookie) => cookie.name.endsWith(".session_token"));
      expect(sessionToken?.httpOnly).toBe(true);
      const cookie = `${sessionToken?.name}=${sessionToken?.value}`;

      const session = await post("auth/session", {}, cookie);
      expect(session.headers["cache-control"]).toBe("no-store");
      const user = session.json().json.data;
      expect(user).toEqual({ id: expect.any(String), roles: ["user"] });

      const whoami = await post("health/session/whoami", {}, cookie);
      expect(whoami.json().json.data).toEqual({
        authenticated: true,
        userId: user.id,
        roles: ["user"],
      });

      const signout = await post("auth/signOut", {}, cookie);
      expect(signout.json().json.status).toBe("success");
      expect(signout.cookies).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: sessionToken?.name, maxAge: 0 })]),
      );
      expect((await post("auth/session", {}, cookie)).json().json.data).toBeNull();

      const restSignUp = await server.inject({
        method: "POST",
        url: "/api/rest/auth/sign-up",
        headers: { origin },
        payload: { ...credentials, email: "rest-auth@example.test", name: "REST User" },
      });
      expect(restSignUp.statusCode).toBe(201);
      expect(restSignUp.json()).toMatchObject({ status: "success" });

      const invalidInput = await server.inject({
        method: "POST",
        url: "/api/rest/auth/sign-in",
        headers: { origin },
        payload: { ...credentials, email: "invalid-email" },
      });
      expect(invalidInput.statusCode).toBe(400);
      expect(invalidInput.json()).toMatchObject({ error: { code: "VALIDATION_FAILED" } });

      const rejectedSignIn = await server.inject({
        method: "POST",
        url: "/api/rest/auth/sign-in",
        headers: { origin },
        payload: { ...credentials, password: "wrong password" },
      });
      expect(rejectedSignIn.statusCode).toBe(401);
      expect(rejectedSignIn.json()).toMatchObject({ error: { code: "AUTH_REJECTED" } });

      const restSignIn = await server.inject({
        method: "POST",
        url: "/api/rest/auth/sign-in",
        headers: { origin },
        payload: credentials,
      });
      expect(restSignIn.json()).toMatchObject({ status: "success", data: null });
      const restToken = restSignIn.cookies.find((item) => item.name.endsWith(".session_token"));
      expect(restToken?.httpOnly).toBe(true);
      const restCookie = `${restToken?.name}=${restToken?.value}`;
      const restSession = await server.inject({
        method: "GET",
        url: "/api/rest/auth/session",
        headers: { cookie: restCookie },
      });
      expect(restSession.json()).toMatchObject({ status: "success", data: user });
      expect((await post("auth/session", {}, restCookie)).json().json.data).toEqual(user);

      const restSignOut = await server.inject({
        method: "POST",
        url: "/api/rest/auth/sign-out",
        headers: { origin, cookie: restCookie },
      });
      expect(restSignOut.json()).toMatchObject({ status: "success" });
      expect(restSignOut.cookies).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: restToken?.name, maxAge: 0 })]),
      );
      expect((await post("auth/session", {}, restCookie)).json().json.data).toBeNull();
    } finally {
      await server.close();
    }
  });
});

describe("passwordless magic link through the real Fastify callbacks", () => {
  it("creates a session only after verification, hashes the link, rejects replay and limits redirects", async () => {
    const runtime = testRuntime();
    const apiOrigin = "http://localhost:4001",
      webOrigin = "http://localhost:4000";
    const records = { user: [], account: [], session: [], verification: [] } as Record<
      string,
      Record<string, unknown>[]
    >;
    let sent: string | undefined;
    const auth = betterAuth({
      baseURL: apiOrigin,
      secret: runtime.env.BETTER_AUTH_SECRET,
      trustedOrigins: [webOrigin, apiOrigin],
      database: memoryAdapter(records),
      emailAndPassword: { enabled: false },
      plugins: [
        admin(),
        magicLink({
          storeToken: "hashed",
          expiresIn: 600,
          sendMagicLink: async ({ url }) => {
            sent = url;
          },
        }),
      ],
    });
    const server = createServer({
      ...runtime,
      env: {
        ...runtime.env,
        NODE_ENV: "production",
        BETTER_AUTH_URL: apiOrigin,
        TIMESTATE_WEB_ORIGIN: webOrigin,
        RESEND_API_KEY: "mock-only-key",
        AUTH_EMAIL_FROM: "Timestate <signin@example.invalid>",
      },
      auth: auth as unknown as ApiHostRuntime["auth"],
    });
    try {
      const start = await server.inject({
        method: "POST",
        url: "/api/rest/auth/magic-link",
        headers: { origin: webOrigin },
        payload: {
          email: "synthetic@example.invalid",
          name: "Test User",
          locale: "en-IN",
          returnTo: "https://unsafe.invalid",
        },
      });
      expect(start.json()).toMatchObject({ status: "success", data: null });
      expect(start.cookies).toHaveLength(0);
      expect(records["user"]).toHaveLength(0);
      expect(sent).toBeDefined();
      if (!sent) throw new Error("No captured magic link");
      const link = new URL(sent);
      expect(link.searchParams.get("callbackURL")).toBe(`${webOrigin}/en-IN/overview`);
      expect(JSON.stringify(records["verification"])).not.toContain(link.searchParams.get("token"));
      const verified = await server.inject({ method: "GET", url: link.pathname + link.search });
      expect(verified.statusCode).toBe(302);
      expect(verified.headers.location).toBe(`${webOrigin}/en-IN/overview`);
      expect(verified.cookies.some((cookie) => cookie.name.endsWith(".session_token"))).toBe(true);
      const cookie = verified.cookies
        .filter((c) => c.name.endsWith(".session_token"))
        .map((c) => `${c.name}=${c.value}`)
        .join("; ");
      const session = await server.inject({
        method: "GET",
        url: "/api/rest/auth/session",
        headers: { cookie },
      });
      expect(session.json()).toMatchObject({ status: "success", data: { roles: ["user"] } });
      const replay = await server.inject({ method: "GET", url: link.pathname + link.search });
      expect(replay.headers.location).toContain("INVALID_TOKEN");
      expect(replay.cookies).toHaveLength(0);
      expect(records["user"]).toHaveLength(1);
      const pw = await server.inject({
        method: "POST",
        url: "/api/rest/auth/sign-in",
        headers: { origin: webOrigin },
        payload: { email: "synthetic@example.invalid", password: "not-password" },
      });
      expect(pw.json().status).toBe("failed");
    } finally {
      await server.close();
    }
  });
});
