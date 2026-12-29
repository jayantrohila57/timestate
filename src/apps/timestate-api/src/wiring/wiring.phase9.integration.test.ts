import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { createTimestateAuth } from "@timestate/feature/auth";
import {
  auditLog,
  authUser,
  closeDb,
  createDb,
  pingDb,
  privateFolder,
} from "@timestate/packages/db";
import { isOk } from "@timestate/packages/errors";
import { createLogger } from "@timestate/packages/logger";

import { attachAppEventsServices } from "@/runtime/runtime.events.js";
import { attachAppPolicyServices } from "@/runtime/runtime.policy.js";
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
    } as TimestateApiRuntime["env"],
    logger,
    database,
    s3: { destroy: () => undefined } as TimestateApiRuntime["s3"],
    objectStorage: {
      bucket: "phase9-test",
      ensureBucket: async () => undefined,
      ping: async () => undefined,
      putObject: async () => undefined,
      getObjectBody: async () => new Uint8Array(),
      deleteObject: async () => undefined,
      objectExists: async () => false,
      listObjectKeys: async () => [],
    },
    ollama: {} as TimestateApiRuntime["ollama"],
    auth: {} as TimestateApiRuntime["auth"],
    addShutdownHook: () => undefined,
  };

  return attachAppEventsServices(attachAppPolicyServices(base));
}

describe("phase 9 — core app integration (Postgres)", () => {
  it("creates a folder with audit + event, scopes list, and denies forbidden roles", async ({
    skip,
  }) => {
    if (!integrationEnabled) {
      skip();
    }

    const database = createDb({ connectionString: integrationUrl });

    const origin = "http://localhost:4001";
    const webOrigin = "http://localhost:4000";
    const runtime = createIntegrationRuntime(database);
    const auth = createTimestateAuth({
      passwordTestMode: true,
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

      const roots = await rpc("privateFiles/folderList", {}, adminCookie);
      const systemRoots = roots.json().json.data.items as { id: string; systemKey: string }[];
      expect(systemRoots.map((folder) => folder.systemKey).sort()).toEqual([
        "banking",
        "credit_borrowing",
        "insurance",
        "investments",
        "payments",
        "retirement",
        "uncategorized",
      ]);
      const parentId = systemRoots.find((folder) => folder.systemKey === "banking")?.id;
      expect(parentId).toBeDefined();
      const deniedRoot = await rpc(
        "privateFiles/folderCreate",
        { name: "Denied Root" },
        adminCookie,
      );
      expect(deniedRoot.json().json.error?.code).toBe("VALIDATION_FAILED");
      const created = await rpc(
        "privateFiles/folderCreate",
        { name: "Integrated Folder", parentId },
        adminCookie,
      );
      expect(created.json().json).toMatchObject({
        status: "success",
        data: { name: "Integrated Folder" },
      });
      const folderId = created.json().json.data.id as string;
      const ownerId = created.json().json.data.ownerId as string;

      const auditRows = await database.db
        .select()
        .from(auditLog)
        .where(eq(auditLog.targetId, folderId));
      expect(auditRows).toHaveLength(1);
      expect(auditRows[0]).toMatchObject({
        actionId: "create.folder",
        actorId: ownerId,
        targetType: "folder",
        targetId: folderId,
      });

      expect(events.some((event) => event.id === "folder.created")).toBe(true);

      const adminList = await rpc("privateFiles/folderList", {}, adminCookie);
      expect(adminList.json().json.data.items).toHaveLength(8);
      expect(adminList.json().json.data.items).toContainEqual(
        expect.objectContaining({
          id: folderId,
          name: "Integrated Folder",
          systemKey: null,
          parentId,
        }),
      );

      const forbidden = await rpc("privateFiles/folderCreate", { name: "Denied" }, viewerCookie);
      expect(forbidden.json().json.error?.code).toBe("FORBIDDEN");

      const viewerList = await rpc("privateFiles/folderList", {}, viewerCookie);
      expect(viewerList.json().json.data.items).toHaveLength(7);
      expect(viewerList.json().json.data.items).not.toContainEqual(
        expect.objectContaining({ id: folderId }),
      );
    } finally {
      unsubscribe();
      runtime.events.dispose();
      await server.close();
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

    const runtime = createIntegrationRuntime(database);
    const auth = createTimestateAuth({
      passwordTestMode: true,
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

      const roots = await server.inject({
        method: "POST",
        url: "/api/rpc/privateFiles/folderList",
        headers: { cookie, origin: "http://localhost:4000" },
        payload: { json: { body: {} } },
      });
      const parentId = (roots.json().json.data.items as { id: string; systemKey: string }[]).find(
        (folder) => folder.systemKey === "banking",
      )?.id;
      expect(parentId).toBeDefined();
      const created = await server.inject({
        method: "POST",
        url: "/api/rpc/privateFiles/folderCreate",
        headers: { cookie, origin: "http://localhost:4000" },
        payload: { json: { body: { name: "Still Created", parentId } } },
      });
      expect(created.json().json.status).toBe("success");

      const rows = await database.db
        .select()
        .from(privateFolder)
        .where(eq(privateFolder.ownerId, userId));
      expect(rows).toHaveLength(8);
      const createdRow = rows.find((row) => row.systemKey === null);
      expect(createdRow).toBeDefined();
      expect(warnSpy).toHaveBeenCalled();
      const auditCount = await database.db
        .select()
        .from(auditLog)
        .where(eq(auditLog.targetId, createdRow?.id ?? "missing"));
      expect(auditCount).toHaveLength(0);
      if (createdRow)
        await database.db.delete(privateFolder).where(eq(privateFolder.id, createdRow.id));
    } finally {
      warnSpy.mockRestore();
      runtime.events.dispose();
      await server.close();
      await closeDb(database);
    }
  }, 60_000);
});
