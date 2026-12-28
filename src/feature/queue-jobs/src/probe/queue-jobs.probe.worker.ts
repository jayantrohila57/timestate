import type { Db } from "@timestate/packages-db";
import type { PgBoss } from "@timestate/packages-queue";

import { createProbeJobHandler } from "./queue-jobs.probe.handler.js";
import { ensureProbeQueue } from "./queue-jobs.probe.producer.js";
import { PROBE_QUEUE_NAME } from "./queue-jobs.probe.schema.js";

export type RegisterProbeWorkerOptions = {
  db: Db;
};

export async function registerProbeWorker(
  boss: PgBoss,
  options: RegisterProbeWorkerOptions,
): Promise<() => Promise<void>> {
  await ensureProbeQueue(boss);
  const handler = createProbeJobHandler({ db: options.db });
  await boss.work(PROBE_QUEUE_NAME, { batchSize: 1, localConcurrency: 1 }, handler);
  return async () => {
    await boss.offWork(PROBE_QUEUE_NAME);
  };
}
