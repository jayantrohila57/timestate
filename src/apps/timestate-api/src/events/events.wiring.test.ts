import { execSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { appMeta, closeDb, createDb, pingDb } from "@timestate/packages/db";
import { isOk } from "@timestate/packages/errors";

import { runFixtureMutation } from "./events.mutation.js";
import { createWiringFixtureEventsRuntime } from "./events.wiring.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..");

const integrationUrl =
  process.env.DATABASE_URL ?? "postgresql://timestate:localdev@localhost:4003/timestate";

let postgresEnabled = false;

beforeAll(async () => {
  const database = createDb({ connectionString: integrationUrl });
  try {
    const ping = await pingDb(database.db);
    postgresEnabled = isOk(ping);
    if (postgresEnabled) {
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

describe("createWiringFixtureEventsRuntime", () => {
  it("lists the fixture event in the registry", () => {
    const events = createWiringFixtureEventsRuntime();
    expect(events.registry.ids()).toEqual(["fixture.mutated"]);
    events.dispose();
  });
});

describe("fixture mutation → event delivery", () => {
  it("forwards a validated event to an in-process subscriber after commit", async ({ skip }) => {
    if (!postgresEnabled) {
      skip();
    }

    const events = createWiringFixtureEventsRuntime();
    const database = createDb({ connectionString: integrationUrl });
    const recordKey = `wiring-events-${Date.now()}`;
    const received: Array<{ recordKey: string }> = [];
    const unsubscribe = events.realtimeHub.subscribe((event) => {
      if (event.id === "fixture.mutated") {
        received.push(event.payload as { recordKey: string });
      }
    });

    try {
      const result = await runFixtureMutation(database, events.eventBus, { recordKey });
      expect(result).toEqual({ ok: true, recordKey });
      expect(received).toEqual([{ recordKey }]);
    } finally {
      unsubscribe();
      await database.db.delete(appMeta).where(eq(appMeta.key, recordKey));
      await closeDb(database);
      events.dispose();
    }
  });

  it("does not publish when the mutation fails before commit", async ({ skip }) => {
    if (!postgresEnabled) {
      skip();
    }

    const events = createWiringFixtureEventsRuntime();
    const database = createDb({ connectionString: integrationUrl });
    const recordKey = `wiring-events-fail-${Date.now()}`;
    let publishCount = 0;
    const unsubscribe = events.realtimeHub.subscribe(() => {
      publishCount += 1;
    });

    try {
      const result = await runFixtureMutation(database, events.eventBus, {
        recordKey,
        failBeforeCommit: true,
      });
      expect(result).toEqual({ ok: false, reason: "mutation_failed" });
      expect(publishCount).toBe(0);
    } finally {
      unsubscribe();
      await closeDb(database);
      events.dispose();
    }
  });

  it("stops forwarding bus events after dispose (shutdown hook behavior)", () => {
    const events = createWiringFixtureEventsRuntime();
    let notifyCount = 0;
    events.realtimeHub.subscribe(() => {
      notifyCount += 1;
    });

    events.eventBus.publish("fixture.mutated", { recordKey: "before-dispose" });
    expect(notifyCount).toBe(1);

    events.dispose();
    events.eventBus.publish("fixture.mutated", { recordKey: "after-dispose" });
    expect(notifyCount).toBe(1);
  });
});
