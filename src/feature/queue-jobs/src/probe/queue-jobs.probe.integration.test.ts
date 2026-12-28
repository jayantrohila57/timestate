import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, describe, expect, it } from "vitest";

import { createDb } from "@timestate/packages-db";
import { isOk } from "@timestate/packages-errors";
import { createPgBoss, pingQueue, startPgBoss, stopPgBoss } from "@timestate/packages-queue";

import { enqueueProbeJob } from "./queue-jobs.probe.producer.js";
import { findProbeResultByRunId } from "./queue-jobs.probe.repository.js";
import { registerProbeWorker } from "./queue-jobs.probe.worker.js";

function integrationEnv(name: "QUEUE_INTEGRATION_URL" | "DATABASE_URL"): string | undefined {
  return process.env[name];
}

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const migrationsFolder = resolve(repoRoot, "src/packages/db/drizzle");

const integrationUrl =
  integrationEnv("QUEUE_INTEGRATION_URL") ??
  integrationEnv("DATABASE_URL") ??
  "postgresql://timestate:localdev@localhost:4003/timestate";

let integrationEnabled = false;

async function ensureAppSchema(connectionString: string): Promise<boolean> {
  const database = createDb({ connectionString });
  try {
    await database.db.execute(sql`SELECT 1 FROM queue_probe_result LIMIT 0`);
    return true;
  } catch {
    try {
      await migrate(database.db, { migrationsFolder });
      await database.db.execute(sql`SELECT 1 FROM queue_probe_result LIMIT 0`);
      return true;
    } catch {
      return false;
    }
  } finally {
    await database.pool.end();
  }
}

beforeAll(async () => {
  const boss = createPgBoss(integrationUrl);
  try {
    await startPgBoss(boss);
    const ping = await pingQueue(boss);
    await stopPgBoss(boss);
    integrationEnabled = isOk(ping);
  } catch {
    integrationEnabled = false;
  }
}, 30_000);

async function waitForProbeResult(
  db: ReturnType<typeof createDb>["db"],
  runId: string,
  timeoutMs = 20_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const row = await findProbeResultByRunId(db, runId);
      if (row) {
        return;
      }
    } catch {
      // schema may be rebuilding while other integration suites run
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`probe result not persisted for runId ${runId}`);
}

describe("probe job integration", () => {
  it("enqueue → worker → persisted result", async ({ skip }) => {
    if (!(integrationEnabled && (await ensureAppSchema(integrationUrl)))) {
      skip();
    }

    const runId = randomUUID();
    const database = createDb({ connectionString: integrationUrl });
    const workerBoss = createPgBoss(integrationUrl);
    const producerBoss = createPgBoss(integrationUrl);

    await startPgBoss(workerBoss);
    await startPgBoss(producerBoss);

    const stopWork = await registerProbeWorker(workerBoss, { db: database.db });

    const jobId = await enqueueProbeJob(producerBoss, {
      runId,
      message: "phase-7-probe",
    });
    expect(jobId).toBeTruthy();

    await waitForProbeResult(database.db, runId);

    const row = await findProbeResultByRunId(database.db, runId);
    expect(row?.jobId).toBe(jobId);
    expect(row?.result.runId).toBe(runId);
    expect(row?.messageDigest).toBe(row?.result.messageDigest);

    await stopWork();
    await stopPgBoss(workerBoss);
    await stopPgBoss(producerBoss);
    await database.pool.end();
  }, 60_000);

  it("retries after transient failure without duplicating the result", async ({ skip }) => {
    if (!(integrationEnabled && (await ensureAppSchema(integrationUrl)))) {
      skip();
    }

    const runId = randomUUID();
    const database = createDb({ connectionString: integrationUrl });
    const workerBoss = createPgBoss(integrationUrl);
    const producerBoss = createPgBoss(integrationUrl);

    await startPgBoss(workerBoss);
    await startPgBoss(producerBoss);

    const stopWork = await registerProbeWorker(workerBoss, { db: database.db });

    await enqueueProbeJob(producerBoss, {
      runId,
      message: "retry-me",
      failUntilAttempt: 2,
    });

    await waitForProbeResult(database.db, runId, 30_000);

    const row = await findProbeResultByRunId(database.db, runId);
    expect(row).toBeDefined();

    const { handleProbeJob } = await import("./queue-jobs.probe.handler.js");
    const duplicate = await handleProbeJob(database.db, {
      id: "another-job-id",
      name: "timestate.probe",
      data: { runId, message: "retry-me", failUntilAttempt: 2 },
      expireInSeconds: 60,
      heartbeatSeconds: null,
      retryCount: 0,
      signal: new AbortController().signal,
    });
    expect(duplicate?.runId).toBe(runId);

    const again = await findProbeResultByRunId(database.db, runId);
    expect(again?.jobId).toBe(row?.jobId);

    await stopWork();
    await stopPgBoss(workerBoss);
    await stopPgBoss(producerBoss);
    await database.pool.end();
  }, 60_000);
});
