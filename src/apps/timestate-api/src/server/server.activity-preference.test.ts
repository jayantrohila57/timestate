import type { ApiHostRuntime } from "@timestate/feature/api-host";
import type { SQL } from "drizzle-orm";

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { timestateApiEnv } from "@timestate/packages/config";
import { createLogger } from "@timestate/packages/logger";

import { attachAppEventsServices } from "@/runtime/runtime.events";
import { attachAppPolicyServices } from "@/runtime/runtime.policy";
import { createServer } from "@/server/server.client";

const owner = "synthetic-owner";
function runtime(signedIn: boolean, total = 0) {
  const predicates: SQL[] = [];
  const select = vi.fn((fields?: { total?: unknown }) => {
    const rows = fields?.total ? [{ total: 0 }] : [];
    const chain = Object.assign(Promise.resolve(rows), {
      from: vi.fn(),
      where: vi.fn(),
      orderBy: vi.fn(),
      limit: vi.fn(),
      offset: vi.fn(),
    });
    for (const method of [chain.from, chain.orderBy, chain.limit, chain.offset])
      method.mockReturnValue(chain);
    chain.where.mockImplementation((predicate: SQL) => {
      predicates.push(predicate);
      return chain;
    });
    return chain;
  });
  const values = vi.fn().mockResolvedValue(undefined);
  const transaction = vi.fn(async (callback) =>
    callback({
      execute: vi.fn().mockResolvedValue([]),
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn((predicate: SQL) => {
            predicates.push(predicate);
            return Promise.resolve([{ total }]);
          }),
        }),
      }),
      insert: vi.fn().mockReturnValue({ values }),
    }),
  );
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
  const base: ApiHostRuntime = {
    env,
    logger: createLogger({ name: "activity-test", level: "warn" }),
    database: { db: { transaction, select } } as never,
    s3: { destroy: vi.fn() } as never,
    objectStorage: { bucket: "test", ensureBucket: vi.fn() } as never,
    ollama: {} as never,
    auth: {
      api: {
        getSession: vi
          .fn()
          .mockResolvedValue(signedIn ? { user: { id: owner, role: "user" } } : null),
      },
    } as ApiHostRuntime["auth"],
    addShutdownHook: vi.fn(),
  };
  return {
    runtime: {
      ...attachAppEventsServices(attachAppPolicyServices(base)),
      auditRecorder: { record: vi.fn().mockResolvedValue(true) },
    },
    predicates,
    values,
    transaction,
  };
}

describe("browser preference activity", () => {
  it("mounts on REST and denies unauthenticated activity reports", async () => {
    const fake = runtime(false);
    const server = createServer(fake.runtime);
    try {
      const response = await server.inject({
        method: "POST",
        url: "/api/rest/activities/preference-change",
        payload: { category: "theme" },
      });
      expect(response.statusCode).toBe(401);
      expect(fake.transaction).not.toHaveBeenCalled();
    } finally {
      await server.close();
    }
  });
  it("records only the authenticated actor and allowlisted category", async () => {
    const fake = runtime(true);
    const server = createServer(fake.runtime);
    try {
      const response = await server.inject({
        method: "POST",
        url: "/api/rest/activities/preference-change",
        payload: { category: "theme" },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json().data).toBeNull();
      expect(fake.values).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: owner,
          actionId: "report.preferencechange",
          targetType: "browser-preference",
          targetId: "theme",
          metadata: { source: "browser-reported" },
        }),
      );
      const predicate = fake.predicates[0];
      if (!predicate) throw new Error("Expected actor-scoped predicate");
      const query = new PgDialect().sqlToQuery(predicate);
      expect(query.params).toContain(owner);
      expect(query.params).toContain("report.preferencechange");
      const malicious = await server.inject({
        method: "POST",
        url: "/api/rest/activities/preference-change",
        payload: { category: "theme", ownerId: "foreign", value: "private-setting" },
      });
      expect(malicious.statusCode).not.toBe(200);
      const unsupported = await server.inject({
        method: "POST",
        url: "/api/rest/activities/preference-change",
        payload: { category: "private-setting" },
      });
      expect(unsupported.statusCode).not.toBe(200);
      expect(fake.values).toHaveBeenCalledTimes(1);
    } finally {
      await server.close();
    }
  });
  it("filters the real owner-scoped list by module and result", async () => {
    const fake = runtime(true);
    const server = createServer(fake.runtime);
    try {
      const response = await server.inject({
        method: "GET",
        url: "/api/rest/activities?group=security&outcome=failed&offset=0&limit=25",
      });
      expect(response.statusCode).toBe(200);
      expect(response.json().data).toEqual({ items: [], total: 0, limit: 25, offset: 0 });
      expect(fake.predicates).toHaveLength(2);
      for (const predicate of fake.predicates) {
        const query = new PgDialect().sqlToQuery(predicate);
        expect(query.params).toContain(owner);
        expect(query.params).toContain("revoke.ownsession");
        expect(query.params).toContain("unlink.connectedaccounts");
        expect(query.params).toContain("failed");
        expect(query.params).not.toContain("report.preferencechange");
      }
      const invalid = await server.inject({
        method: "GET",
        url: "/api/rest/activities?group=foreign&actorId=other",
      });
      expect(invalid.statusCode).not.toBe(200);
    } finally {
      await server.close();
    }
  });
  it("bounds reports by actor per minute", async () => {
    const fake = runtime(true, 12);
    const server = createServer(fake.runtime);
    try {
      const response = await server.inject({
        method: "POST",
        url: "/api/rest/activities/preference-change",
        payload: { category: "zoom" },
      });
      expect(response.json().error.code).toBe("RATE_LIMITED");
      expect(fake.values).not.toHaveBeenCalled();
    } finally {
      await server.close();
    }
  });
});
