import type { Db } from "@timestate/packages-db";
import type { Job, WorkHandler } from "@timestate/packages-queue";

import { sha256Hex, utf8ToBytes } from "@timestate/packages-crypto";
import { fromJsDateUtc, toIsoUtc } from "@timestate/packages-time";

import { findProbeResultByRunId, insertProbeResult } from "./queue-jobs.probe.repository.js";
import {
  type ProbeJobPayload,
  type ProbeJobResult,
  probeJobPayloadSchema,
} from "./queue-jobs.probe.schema.js";

export class TransientProbeJobError extends Error {
  constructor(message = "transient probe failure") {
    super(message);
    this.name = "TransientProbeJobError";
  }
}

export type CreateProbeJobHandlerOptions = {
  db: Db;
  now?: () => Date;
};

export function createProbeJobHandler(
  options: CreateProbeJobHandlerOptions,
): WorkHandler<ProbeJobPayload> {
  const now = options.now ?? (() => new Date());

  return async (jobs) => {
    const job = jobs[0];
    if (!job) {
      return;
    }
    await handleProbeJob(options.db, job, now);
  };
}

export async function handleProbeJob(
  db: Db,
  job: Job<ProbeJobPayload>,
  now: () => Date = () => new Date(),
): Promise<ProbeJobResult | undefined> {
  const payload = probeJobPayloadSchema.parse(job.data);
  const existing = await findProbeResultByRunId(db, payload.runId);
  if (existing) {
    return existing.result;
  }

  if (payload.failUntilAttempt !== undefined && job.retryCount < payload.failUntilAttempt) {
    throw new TransientProbeJobError();
  }

  const completedAt = now();
  const result: ProbeJobResult = {
    runId: payload.runId,
    messageDigest: sha256Hex(utf8ToBytes(payload.message)),
    completedAt: toIsoUtc(fromJsDateUtc(completedAt)),
  };

  const inserted = await insertProbeResult(db, {
    runId: payload.runId,
    jobId: job.id,
    messageDigest: result.messageDigest,
    completedAt,
    result,
  });

  if (!inserted) {
    const raced = await findProbeResultByRunId(db, payload.runId);
    return raced?.result;
  }

  return result;
}
