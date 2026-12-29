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

const id = "00000000-0000-4000-8000-000000000001";
const owner = "synthetic-owner";
const createdAt = new Date("2026-12-29T00:00:00.000Z");
const row = {
  id,
  ownerId: owner,
  kind: "upload.completed",
  message: "Upload completed",
  targetId: null,
  createdAt,
  readAt: createdAt,
};
function runtime(signedIn: boolean) {
  const predicates: SQL[] = [];
  const select = vi.fn((fields?: { total?: unknown }) => {
    const rows = fields?.total ? [{ total: 1 }] : [row];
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
  const update = vi.fn().mockReturnValue({
    set: vi.fn().mockReturnValue({
      where: vi.fn((predicate: SQL) => {
        predicates.push(predicate);
        return { returning: vi.fn().mockResolvedValue([{ ...row, readAt: null }]) };
      }),
    }),
  });
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const env = timestateApiEnv.load({ rootDir: appRoot }, { NODE_ENV: "test", LOG_LEVEL: "warn" });
  const base: ApiHostRuntime = {
    env,
    logger: createLogger({ name: "notifications-test", level: "warn" }),
    database: { db: { select, update } } as never,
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
    update,
  };
}

describe("notification REST settings management", () => {
  it("requires authentication to filter inbox and mark unread without touching storage", async () => {
    const fake = runtime(false);
    const server = createServer(fake.runtime);
    try {
      const list = await server.inject({
        method: "GET",
        url: "/api/rest/notifications?status=read&kind=upload.completed",
      });
      const mark = await server.inject({
        method: "POST",
        url: `/api/rest/notifications/${id}/unread`,
      });
      expect(list.statusCode).toBe(401);
      expect(mark.statusCode).toBe(401);
      expect(fake.update).not.toHaveBeenCalled();
    } finally {
      await server.close();
    }
  });
  it("filters actual mounted list and marks the signed-in owner's notification unread", async () => {
    const fake = runtime(true);
    const server = createServer(fake.runtime);
    try {
      const list = await server.inject({
        method: "GET",
        url: "/api/rest/notifications?status=read&kind=upload.completed&limit=25&offset=0",
      });
      expect(list.statusCode).toBe(200);
      expect(list.json().data).toMatchObject({
        items: [{ id, readAt: createdAt.toISOString() }],
        total: 1,
        limit: 25,
        offset: 0,
      });
      const mark = await server.inject({
        method: "POST",
        url: `/api/rest/notifications/${id}/unread`,
      });
      expect(mark.statusCode).toBe(200);
      expect(mark.json().data).toMatchObject({ id, readAt: null });
      expect(mark.json().data).not.toHaveProperty("ownerId");
      const queries = fake.predicates.map((predicate) => new PgDialect().sqlToQuery(predicate));
      expect(queries.every((query) => query.params[0] === owner)).toBe(true);
      expect(queries[0]?.sql).toContain('"read_at" is not null');
      expect(queries[0]?.params).toContain("upload.completed");
      expect(queries.at(-1)?.params).toContain(id);
      const spec = await server.inject({ method: "GET", url: "/api/rest/openapi.json" });
      expect(spec.json().paths["/notifications/{id}/unread"].post).toBeDefined();
    } finally {
      await server.close();
    }
  });
});
