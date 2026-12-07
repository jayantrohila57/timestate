import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bank, closeDb, createDb, pingDb } from "@timestate/packages-db";
import { isOk } from "@timestate/packages-errors";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { beforeAll, describe, expect, it } from "vitest";
import {
  createBankTestServer,
  FIXTURE_USER_ID_HEADER,
  FIXTURE_USER_ROLES_HEADER,
} from "./bank.test-host.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const migrationsFolder = resolve(repoRoot, "src/packages/db/drizzle");
const initMigrationSql = readFileSync(resolve(migrationsFolder, "0000_init.sql"), "utf8");
const migrationJournal = JSON.parse(
  readFileSync(resolve(migrationsFolder, "meta/_journal.json"), "utf8"),
) as { entries: Array<{ idx: number; when: number; tag: string }> };

/** Drizzle journal hash for `0000_init` (stable for this repo). */
const migration0000Hash = "9de63044da1be168b4f0bf26db389b939863939a1359bab55da42d7edb3e8db6";

const defaultBankDbUrl = "postgresql://timestate:localdev@localhost:4003/timestate_bank_test";

const integrationUrl =
  process.env.BANK_INTEGRATION_URL ?? process.env.DATABASE_URL ?? defaultBankDbUrl;

let integrationEnabled = false;

async function ensureIntegrationDatabase(): Promise<void> {
  const parsed = new URL(integrationUrl);
  const databaseName = parsed.pathname.replace(/^\//, "");
  if (databaseName.length === 0) {
    return;
  }
  parsed.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: parsed.toString() });
  await admin.connect();
  try {
    const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [
      databaseName,
    ]);
    if (exists.rowCount === 0) {
      if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
        throw new Error(`unsafe integration database name: ${databaseName}`);
      }
      await admin.query(`CREATE DATABASE "${databaseName}"`);
    }
  } finally {
    await admin.end();
  }
}

beforeAll(async () => {
  try {
    await ensureIntegrationDatabase();
  } catch {
    integrationEnabled = false;
    return;
  }
  const probe = createDb({ connectionString: integrationUrl });
  try {
    const ping = await pingDb(probe.db);
    integrationEnabled = isOk(ping);
  } finally {
    await closeDb(probe);
  }
}, 30_000);

async function resetDatabase(): Promise<void> {
  const client = new pg.Client({ connectionString: integrationUrl });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock(90210)");
    await client.query(
      "DROP SCHEMA IF EXISTS drizzle CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public;",
    );
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock(90210)");
    } catch {
      // ignore unlock failures after a dropped connection
    }
    await client.end();
  }
}

async function migrateFresh(database: ReturnType<typeof createDb>): Promise<void> {
  await migrate(database.db, { migrationsFolder });
}

async function seedDrizzleJournal(throughMigrationTag: string): Promise<void> {
  const client = new pg.Client({ connectionString: integrationUrl });
  await client.connect();
  try {
    const entry = migrationJournal.entries.find((item) => item.tag === throughMigrationTag);
    if (entry === undefined) {
      throw new Error(`missing migration journal entry for ${throughMigrationTag}`);
    }
    await client.query("CREATE SCHEMA drizzle");
    await client.query(`
      CREATE TABLE drizzle.__drizzle_migrations (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint
      )
    `);
    await client.query(
      "INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)",
      [migration0000Hash, entry.when],
    );
  } finally {
    await client.end();
  }
}

describe("bank postgres integration", () => {
  it("applies migrations on a fresh database", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    await resetDatabase();
    const database = createDb({ connectionString: integrationUrl });
    try {
      await migrateFresh(database);
      const rows = await database.db.execute(
        sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'bank'`,
      );
      expect(rows.rows).toHaveLength(1);
    } finally {
      await closeDb(database);
    }
  }, 60_000);

  it("upgrades from the initial migration to the current schema", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    await resetDatabase();
    const client = new pg.Client({ connectionString: integrationUrl });
    await client.connect();
    await client.query(initMigrationSql);
    await client.end();
    await seedDrizzleJournal("0000_init");

    const database = createDb({ connectionString: integrationUrl });
    try {
      await migrateFresh(database);
      const rows = await database.db.execute(
        sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'bank'`,
      );
      expect(rows.rows).toHaveLength(1);
    } finally {
      await closeDb(database);
    }
  }, 60_000);

  it("create → list scoped → auth and validation envelopes", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    await resetDatabase();
    const database = createDb({ connectionString: integrationUrl });
    await migrateFresh(database);
    const server = createBankTestServer({ database });

    const adminHeaders = {
      [FIXTURE_USER_ID_HEADER]: "admin-a",
      [FIXTURE_USER_ROLES_HEADER]: "admin",
    };
    const viewerHeaders = {
      [FIXTURE_USER_ID_HEADER]: "viewer-v",
      [FIXTURE_USER_ROLES_HEADER]: "viewer",
    };

    function fixtureHeaders(identity?: Record<string, string>) {
      return identity ?? {};
    }

    try {
      const anonymous = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        payload: { json: { body: { name: "Hidden" } } },
      });
      expect(anonymous.json().json).toMatchObject({ error: { code: "UNAUTHORIZED" } });

      const forbiddenCreate = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        headers: fixtureHeaders(viewerHeaders),
        payload: { json: { body: { name: "No Access" } } },
      });
      expect(forbiddenCreate.json().json).toMatchObject({ error: { code: "FORBIDDEN" } });

      const invalid = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        headers: fixtureHeaders(adminHeaders),
        payload: { json: { body: { name: "" } } },
      });
      expect(invalid.json().json).toMatchObject({ error: { code: "VALIDATION_FAILED" } });

      const created = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        headers: fixtureHeaders(adminHeaders),
        payload: { json: { body: { name: "Primary Bank" } } },
      });
      expect(created.json().json).toMatchObject({
        status: "success",
        data: { name: "Primary Bank", ownerId: "admin-a" },
      });
      const createdId = created.json().json.data.id as string;

      await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        headers: {
          ...fixtureHeaders(adminHeaders),
          [FIXTURE_USER_ID_HEADER]: "admin-b",
        },
        payload: { json: { body: { name: "Other Bank" } } },
      });

      const viewerList = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/list",
        headers: fixtureHeaders(viewerHeaders),
        payload: { json: { body: {} } },
      });
      expect(viewerList.json().json.data.items).toEqual([]);

      const adminList = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/list",
        headers: fixtureHeaders(adminHeaders),
        payload: { json: { body: {} } },
      });
      expect(adminList.json().json.data.items).toHaveLength(2);

      const viewerOwned = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/create",
        headers: {
          ...fixtureHeaders(viewerHeaders),
          [FIXTURE_USER_ROLES_HEADER]: "admin,viewer",
        },
        payload: { json: { body: { name: "Viewer Owned" } } },
      });
      expect(viewerOwned.json().json.status).toBe("success");

      const viewerScoped = await server.inject({
        method: "POST",
        url: "/api/rpc/bank/list",
        headers: fixtureHeaders(viewerHeaders),
        payload: { json: { body: {} } },
      });
      expect(viewerScoped.json().json.data.items).toMatchObject([
        { name: "Viewer Owned", ownerId: "viewer-v" },
      ]);

      const restCreate = await server.inject({
        method: "POST",
        url: "/api/rest/banks",
        headers: fixtureHeaders(adminHeaders),
        payload: { name: "REST Bank" },
      });
      expect(restCreate.statusCode).toBe(201);
      expect(restCreate.json()).toMatchObject({
        status: "success",
        data: { name: "REST Bank", ownerId: "admin-a" },
      });

      const restList = await server.inject({
        method: "GET",
        url: "/api/rest/banks",
        headers: fixtureHeaders(adminHeaders),
      });
      expect(restList.statusCode).toBe(200);
      const restIds = restList.json().data.items.map((item: { id: string }) => item.id);
      expect(restIds).toContain(createdId);
      expect(restIds).toContain(restCreate.json().data.id);

      const spec = await server.inject({ method: "GET", url: "/api/rest/openapi.json" });
      expect(spec.json().paths["/banks"].post).toBeDefined();
      expect(spec.json().paths["/banks"].get).toBeDefined();

      await database.db.delete(bank);
      const afterDelete = await server.inject({
        method: "GET",
        url: "/api/rest/banks",
        headers: fixtureHeaders(adminHeaders),
      });
      expect(afterDelete.json().data.items).toHaveLength(0);
    } finally {
      await server.close();
      await closeDb(database);
    }
  }, 90_000);
});
