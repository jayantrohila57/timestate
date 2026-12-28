import { beforeAll, describe, expect, it } from "vitest";

import { isOk } from "@timestate/packages-errors";

import { createPgBoss, startPgBoss, stopPgBoss } from "./queue.client.js";
import { pingQueue } from "./queue.health.js";

function integrationEnv(name: "QUEUE_INTEGRATION_URL" | "DATABASE_URL"): string | undefined {
  return process.env[name];
}

const integrationUrl =
  integrationEnv("QUEUE_INTEGRATION_URL") ??
  integrationEnv("DATABASE_URL") ??
  "postgresql://timestate:localdev@localhost:4003/timestate";

let integrationEnabled = false;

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

describe("pg-boss integration", () => {
  it("migrates schema, sends a job, and runs a worker handler", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const queueName = `timestate-integration-${Date.now()}`;
    const boss = createPgBoss(integrationUrl);
    await startPgBoss(boss);
    await pingQueue(boss);
    await boss.createQueue(queueName);

    const received = await new Promise<unknown>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("job handler timeout")), 15_000);
      void boss.work(queueName, async (jobs) => {
        const job = jobs[0];
        if (!job) {
          return;
        }
        clearTimeout(timeout);
        resolve(job.data);
      });
      void boss.send(queueName, { probe: true }).catch(reject);
    });

    expect(received).toEqual({ probe: true });

    await boss.offWork(queueName);
    await stopPgBoss(boss);
  }, 30_000);
});
