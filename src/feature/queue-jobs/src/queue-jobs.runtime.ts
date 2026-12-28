import type { Db } from "@timestate/packages-db";

import { createPgBoss, startPgBoss, stopPgBoss } from "@timestate/packages-queue";

import { registerProbeWorker } from "./probe/queue-jobs.probe.worker.js";

/** Reusable host lifecycle; the existing PgBoss probe is the only registered job. */
export async function startQueueJobConsumer(options: {
  connectionString: string;
  db: Db;
  onError: (error: unknown) => void;
}): Promise<{ stop: () => Promise<void> }> {
  const boss = createPgBoss({ connectionString: options.connectionString, boss: { max: 4 } });
  boss.on("error", options.onError);
  let stopWork: (() => Promise<void>) | undefined;
  let stopping: Promise<void> | undefined;
  const stop = () => {
    stopping ??= (async () => {
      try {
        await stopWork?.();
      } finally {
        await stopPgBoss(boss);
      }
    })();
    return stopping;
  };
  try {
    await startPgBoss(boss);
    stopWork = await registerProbeWorker(boss, { db: options.db });
    return { stop };
  } catch (error) {
    await stop().catch(options.onError);
    throw error;
  }
}
