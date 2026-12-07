import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createTimestateAuth } from "@timestate/feature/auth";
import { auditLog, authUser, bank, closeDb, createDb, pingDb } from "@timestate/packages/db";
import { isOk } from "@timestate/packages/errors";
import { createLogger } from "@timestate/packages/logger";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { attachAppEventsServices } from "@/runtime/runtime.events.js";
import { attachAppPolicyServices } from "@/runtime/runtime.policy.js";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";
import { createServer } from "@/server/server.client.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..");
const integrationUrl =
  process.env.DATABASE_URL ?? "postgresql://timestate:localdev@localhost:4003/timestate";

let integrationEnabled = false;

beforeAll(async () => {
  const database = createDb({ connectionString: integrationUrl });
  try {
    const ping = await pingDb(database.db);
    integrationEnabled = isOk(ping);
    if (integrationEnabled) {
      execSync("pnpm --filter @timestate/packages-db db:migrate", {
        cwd: repoRoot,
        env: { ...process.env, DATABASE_URL: integrationUrl },
        stdio: "ignore",
      });
    }
  } finally {
    await closeDb(database);
  }
}, 60_000);

function createIntegrationRuntime(database: ReturnType<typeof createDb>): TimestateApiRuntime {
  const logger = createLogger({ name: "timestate-api-phase9", level: "warn" });
  const base = {
    env: {
      BETTER_AUTH_URL: "http://localhost:4001",
      BETTER_AUTH_SECRET: "phase9-test-secret-phase9-test-secret",
      TIMESTATE_WEB_ORIGIN: "http://localhost:4000",
      TIMESTATE_CONSOLE_ORIGIN: "http://localhost:4007",
    } as TimestateApiRuntime["env"],
    logger,
    database,
    s3: { destroy: () => undefined } as TimestateApiRuntime["s3"],
    objectStorage: { bucket: "phase9-test", ensureBucket: async () => undefined },
    ollama: {} as TimestateApiRuntime["ollama"],
    auth: {} as TimestateApiRuntime["auth"],
    addShutdownHook: () => undefined,
  };

  return attachAppEventsServices(attachAppPolicyServices(base));
}

describe("phase 9 — core app integration (Postgres)", () => {
  it("creates a bank with audit + event, scopes list, and denies forbidden roles", async ({
    skip,
  }) => {
    if (!integrationEnabled) {
      skip();
    }

    const database = createDb({ connectionString: integrationUrl });
    await database.db.delete(bank);

    const origin = "http://localhost:4001";
    const webOrigin = "http://localhost:4000";
    const runtime = createIntegrationRuntime(database);
    const auth = createTimestateAuth({
      db: database.db,
      secret: runtime.env.BETTER_AUTH_SECRET,
      baseURL: origin,
      trustedOrigins: [webOrigin],
    });
    const server = createServer({ ...runtime, auth });
    const events: Array<{ id: string; payload: unknown }> = [];
    const unsubscribe = runtime.events.eventBus.subscribeAll((event) => {
      events.push({ id: event.id, payload: event.payload });
    });

    const adminCredentials = {
      email: `phase9-admin-${randomUUID()}@example.test`,
      password: "test password 123",
      name: "Phase 9 Admin",
    };
    const viewerCredentials = {
      email: `phase9-viewer-${randomUUID()}@example.test`,
      password: "test password 123",
      name: "Phase 9 Viewer",
    };

    function rpc(path: string, body: object, cookie?: string) {
      return server.inject({
        method: "POST",
        url: `/api/rpc/${path}`,
        headers: { origin: webOrigin, ...(cookie === undefined ? {} : { cookie }) },
        payload: { json: { body } },
      });
    }

    async function signUpAndPromote(
      credentials: typeof adminCredentials,
      role: "admin" | "viewer",
    ): Promise<string> {
      const signup = await rpc("auth/signUp", credentials);
      expect(signup.json().json.status).toBe("success");
      const signupToken = signup.cookies.find((c) => c.name.endsWith(".session_token"));
      const signupCookie = `${signupToken?.name}=${signupToken?.value}`;
      const session = await rpc("auth/session", {}, signupCookie);
      const userId = session.json().json.data.id as string;
      await database.db.update(authUser).set({ role }).where(eq(authUser.id, userId));

      await rpc("auth/signOut", {}, signupCookie);
      const signin = await rpc("auth/signIn", {
        email: credentials.email,
        password: credentials.password,
      });
      expect(signin.json().json.status).toBe("success");
      const token = signin.cookies.find((c) => c.name.endsWith(".session_token"));
      return `${token?.name}=${token?.value}`;
    }

    try {
      const adminCookie = await signUpAndPromote(adminCredentials, "admin");
      const viewerCookie = await signUpAndPromote(viewerCredentials, "viewer");

      const created = await rpc("bank/create", { name: "Integrated Bank" }, adminCookie);
      expect(created.json().json).toMatchObject({
        status: "success",
        data: { name: "Integrated Bank" },
      });
      const bankId = created.json().json.data.id as string;
      const ownerId = created.json().json.data.ownerId as string;

      const auditRows = await database.db
        .select()
        .from(auditLog)
        .where(eq(auditLog.targetId, bankId));
      expect(auditRows).toHaveLength(1);
      expect(auditRows[0]).toMatchObject({
        actionId: "create.bank",
        actorId: ownerId,
        targetType: "bank",
        targetId: bankId,
      });

      expect(events.some((event) => event.id === "bank.created")).toBe(true);

      const adminList = await rpc("bank/list", {}, adminCookie);
      expect(adminList.json().json.data.items).toEqual([
        expect.objectContaining({ id: bankId, name: "Integrated Bank" }),
      ]);

      const forbidden = await rpc("bank/create", { name: "Denied" }, viewerCookie);
      expect(forbidden.json().json.error?.code).toBe("FORBIDDEN");

      const viewerList = await rpc("bank/list", {}, viewerCookie);
      expect(viewerList.json().json.data.items).toEqual([]);
    } finally {
      unsubscribe();
      runtime.events.dispose();
      await server.close();
      await database.db.delete(bank);
      await closeDb(database);
    }
  }, 90_000);

  it("logs a warning but keeps the mutation when audit append fails after commit", async ({
    skip,
  }) => {
    if (!integrationEnabled) {
      skip();
    }

    const database = createDb({ connectionString: integrationUrl });
    await database.db.delete(bank);
    await database.db.delete(auditLog);

    const runtime = createIntegrationRuntime(database);
    const auth = createTimestateAuth({
      db: database.db,
      secret: runtime.env.BETTER_AUTH_SECRET,
      baseURL: "http://localhost:4001",
      trustedOrigins: ["http://localhost:4000"],
    });
    const failingAuditRuntime: TimestateApiRuntime = {
      ...runtime,
      auditRecorder: {
        record: vi.fn().mockRejectedValue(new Error("audit store unavailable")),
      },
    };
    const server = createServer({ ...failingAuditRuntime, auth });
    const warnSpy = vi.spyOn(runtime.logger, "warn");

    try {
      const email = `audit-fail-${randomUUID()}@example.test`;
      const password = "test password 123";
      const signup = await server.inject({
        method: "POST",
        url: "/api/rpc/auth/signUp",
        headers: { origin: "http://localhost:4000" },
        payload: {
          json: {
            body: {
              email,
              password,
              name: "A",
            },
          },
        },
      });
      const signupToken = signup.cookies.find((c) => c.name.endsWith(".session_token"));
      const signupCookie = `${signupToken?.name}=${signupToken?.value}`;
      const session = await server.inject({
        method: "POST",
        url: "/api/rpc/auth/session",
        headers: { cookie: signupCookie },
        payload: { json: { body: {} } },
      });
      const userId = session.json().json.data.id as string;
      await database.db.update(authUser).set({ role: "admin" }).where(eq(authUser.id, userId));
      await server.inject({
        method: "POST",
        url: "/api/rpc/auth/signOut",
        headers: { cookie: signupCookie, origin: "http://localhost:4000" },
        payload: { json: { body: {} } },
      });
      const signin = await server.inject({
        method: "POST",
        url: "/api/rpc/auth/signIn",
        headers: { origin: "http://localhost:4000" },
        payload: { json: { body: { email, password } } },
      });
      const token = signin.cookies.find((c) => c.name.endsWith(".session_token"));
      const cookie = `${token?.name}=${token?.value}`;

      const created = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        headers: { cookie, origin: "http://localhost:4000" },
        payload: { json: { body: { name: "Still Created" } } },
      });
      expect(created.json().json.status).toBe("success");

      const rows = await database.db.select().from(bank);
      expect(rows).toHaveLength(1);
      expect(warnSpy).toHaveBeenCalled();
      const auditCount = await database.db.select().from(auditLog);
      expect(auditCount).toHaveLength(0);
    } finally {
      warnSpy.mockRestore();
      runtime.events.dispose();
      await server.close();
      await database.db.delete(bank);
      await closeDb(database);
    }
  }, 60_000);
});
