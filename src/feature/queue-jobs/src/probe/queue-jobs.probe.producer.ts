import type { PgBoss, SendOptions } from "@timestate/packages-queue";

import {
  PROBE_QUEUE_NAME,
  type ProbeJobPayload,
  probeQueueOptions,
} from "./queue-jobs.probe.schema.js";

const probeSendOptions: SendOptions = {
  ...probeQueueOptions,
};

export async function ensureProbeQueue(boss: PgBoss): Promise<void> {
  await boss.createQueue(PROBE_QUEUE_NAME, probeQueueOptions);
}

/** Enqueue a probe job without registering a worker (tests, scripts, future API triggers). */
export async function enqueueProbeJob(
  boss: PgBoss,
  payload: ProbeJobPayload,
  options?: SendOptions,
): Promise<string | null> {
  await ensureProbeQueue(boss);
  return boss.send(PROBE_QUEUE_NAME, payload, { ...probeSendOptions, ...options });
}
