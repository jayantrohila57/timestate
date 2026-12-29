import type { Db } from "@timestate/packages-db";
import type { PgBoss } from "@timestate/packages-queue";

import { createPgBoss, startPgBoss, stopPgBoss } from "@timestate/packages-queue";

import { registerProbeWorker } from "./probe/queue-jobs.probe.worker.js";

/** Reusable host lifecycle with explicitly provided domain consumers. */
export async function startQueueJobConsumer(options: {
  connectionString: string;
  db: Db;
  onError: (error: unknown) => void;
  registerDomainWorkers?: (boss: PgBoss) => Promise<() => Promise<void>>;
}): Promise<{ stop: () => Promise<void> }> {
  const boss = createPgBoss({ connectionString: options.connectionString, boss: { max: 4 } });
  boss.on("error", options.onError);
  const stops: (() => Promise<void>)[] = [];
  let stopping: Promise<void> | undefined;
  const stop = () => {
    stopping ??= (async () => {
      try {
        for (const stopWorker of stops.reverse()) await stopWorker().catch(options.onError);
      } finally {
        await stopPgBoss(boss);
      }
    })();
    return stopping;
  };
  try {
    await startPgBoss(boss);
    stops.push(await registerProbeWorker(boss, { db: options.db }));
    if (options.registerDomainWorkers) stops.push(await options.registerDomainWorkers(boss));
    return { stop };
  } catch (error) {
    await stop().catch(options.onError);
    throw error;
  }
}
