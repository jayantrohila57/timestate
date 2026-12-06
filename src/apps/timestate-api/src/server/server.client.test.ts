import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ApiHostRuntime } from "@timestate/feature/api-host";
import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin } from "better-auth/plugins";
import { describe, expect, it, vi } from "vitest";
import { createServer } from "@/server/server.client";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function testRuntime(): ApiHostRuntime {
  const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
  const logger = createLogger({ name: "timestate-api-test", level: "warn" });
  return {
    env,
    logger,
    database: {} as never,
    s3: { destroy: vi.fn() } as never,
    objectStorage: { bucket: "test", ensureBucket: vi.fn() } as never,
    ollama: {} as never,
    auth: {} as never,
  };
}

describe("createServer", () => {
  it("returns 404 outside /api/rpc", async () => {
    const server = createServer(testRuntime());

    const root = await server.inject({ method: "GET", url: "/" });
    expect(root.statusCode).toBe(404);

    await server.close();
  });
});

describe("Better Auth over oRPC", () => {
  it("issues a cookie, resolves the same session in RPC, and revokes it on sign-out", async () => {
    const runtime = testRuntime();
    const origin = "http://localhost:4001";
    const auth = betterAuth({
      baseURL: origin,
      secret: runtime.env.BETTER_AUTH_SECRET,
      database: memoryAdapter({ user: [], account: [], session: [], verification: [] }),
      emailAndPassword: { enabled: true },
      plugins: [admin()],
    });
    const server = createServer({
      ...runtime,
      env: { ...runtime.env, BETTER_AUTH_URL: origin },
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
      expect(rejected.json().json.error?.code).toBe("AUTH_REJECTED");
      expect(rejected.headers["set-cookie"]).toBeUndefined();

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
    } finally {
      await server.close();
    }
  });
});
