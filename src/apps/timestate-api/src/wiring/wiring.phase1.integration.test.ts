import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { auditLog, createDb, pingDb } from "@timestate/packages/db";
import { isOk } from "@timestate/packages/errors";
import { createLogger } from "@timestate/packages/logger";

import { attachAppEventsServices } from "@/runtime/runtime.events.js";
import { attachAppPolicyServices } from "@/runtime/runtime.policy.js";
import { createWiringTestServer } from "./wiring.test-host.js";

const integrationUrl =
  process.env.DATABASE_URL ?? "postgresql://timestate:localdev@localhost:4003/timestate";

let integrationEnabled = false;

beforeAll(async () => {
  const database = createDb({ connectionString: integrationUrl });
  try {
    const ping = await pingDb(database.db);
    integrationEnabled = isOk(ping);
  } finally {
    await database.pool.end();
  }
}, 30_000);

function createIntegrationRuntime(): TimestateApiRuntime {
  const database = createDb({ connectionString: integrationUrl });
  const logger = createLogger({ name: "timestate-api-wiring-test", level: "warn" });
  const base = {
    env: {} as TimestateApiRuntime["env"],
    logger,
    database,
    s3: { destroy: () => undefined } as TimestateApiRuntime["s3"],
    objectStorage: {
      bucket: "wiring-test",
      ensureBucket: async () => undefined,
      ping: async () => undefined,
      putObject: async () => undefined,
      getObjectBody: async () => new Uint8Array(),
      deleteObject: async () => undefined,
      objectExists: async () => false,
      listObjectKeys: async () => [],
    },
    ollama: {} as TimestateApiRuntime["ollama"],
    auth: {
      api: { getSession: vi.fn().mockResolvedValue(null) },
    } as TimestateApiRuntime["auth"],
    addShutdownHook: () => undefined,
  };

  return attachAppEventsServices(attachAppPolicyServices(base));
}

async function countAuditRowsByExecution(
  db: TimestateApiRuntime["database"]["db"],
  executionId: string,
) {
  const rows = await db.select().from(auditLog).where(eq(auditLog.executionId, executionId));
  return rows.length;
}

describe("phase 1 — permissions and audit (Postgres)", () => {
  it("records auditable fixture actions for permitted actors", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const runtime = createIntegrationRuntime();
    const server = createWiringTestServer(runtime);
    const executionId = randomUUID();
    const targetId = `folder-${randomUUID()}`;

    try {
      const before = await countAuditRowsByExecution(runtime.database.db, executionId);

      const response = await server.inject({
        method: "POST",
        url: "/api/rpc/fixture/invoke",
        payload: {
          json: {
            body: {
              actionId: "create.folder",
              executionId,
              targetId,
              subject: { id: "actor-admin", roles: ["admin"] },
            },
          },
        },
      });

      expect(response.statusCode, response.body).toBe(200);
      expect(response.json().json).toMatchObject({
        status: "success",
        data: { actionId: "create.folder", executionId, targetId, audited: true },
        error: null,
      });

      const after = await countAuditRowsByExecution(runtime.database.db, executionId);
      expect(after - before).toBe(1);

      const [row] = await runtime.database.db
        .select()
        .from(auditLog)
        .where(eq(auditLog.executionId, executionId));

      expect(row).toMatchObject({
        actionId: "create.folder",
        actorId: "actor-admin",
        executionId,
        targetType: "folder",
        targetId,
      });
    } finally {
      await server.close();
      await runtime.database.pool.end();
    }
  }, 30_000);

  it("returns FORBIDDEN without an audit row when permission is denied", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const runtime = createIntegrationRuntime();
    const server = createWiringTestServer(runtime);
    const executionId = randomUUID();

    try {
      const before = await countAuditRowsByExecution(runtime.database.db, executionId);

      const response = await server.inject({
        method: "POST",
        url: "/api/rpc/fixture/invoke",
        payload: {
          json: {
            body: {
              actionId: "create.folder",
              executionId,
              targetId: "folder-denied",
              subject: { id: "actor-viewer", roles: ["viewer"] },
            },
          },
        },
      });

      expect(response.json().json).toMatchObject({
        status: "failed",
        error: { code: "FORBIDDEN" },
        data: null,
      });

      const after = await countAuditRowsByExecution(runtime.database.db, executionId);
      expect(after - before).toBe(0);
    } finally {
      await server.close();
      await runtime.database.pool.end();
    }
  }, 30_000);

  it("skips audit rows for successful non-auditable actions", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const runtime = createIntegrationRuntime();
    const server = createWiringTestServer(runtime);
    const executionId = randomUUID();

    try {
      const before = await countAuditRowsByExecution(runtime.database.db, executionId);

      const response = await server.inject({
        method: "POST",
        url: "/api/rpc/fixture/invoke",
        payload: {
          json: {
            body: {
              actionId: "list.folder",
              executionId,
              targetId: "folder-list",
              subject: { id: "actor-viewer", roles: ["viewer"] },
            },
          },
        },
      });

      expect(response.json().json).toMatchObject({
        status: "success",
        data: { actionId: "list.folder", audited: false },
      });

      const after = await countAuditRowsByExecution(runtime.database.db, executionId);
      expect(after - before).toBe(0);
    } finally {
      await server.close();
      await runtime.database.pool.end();
    }
  }, 30_000);
});
