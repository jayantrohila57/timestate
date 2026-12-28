import { z } from "zod";

import { isoDateTimeStringSchema } from "@timestate/packages-time";

export const PROBE_QUEUE_NAME = "timestate.probe" as const;

export const probeJobPayloadSchema = z.object({
  runId: z.string().min(1),
  message: z.string().min(1),
  /** When set, the handler throws until `job.retryCount` reaches this value (transient failure). */
  failUntilAttempt: z.number().int().nonnegative().optional(),
});

export type ProbeJobPayload = z.infer<typeof probeJobPayloadSchema>;

export const probeJobResultSchema = z.object({
  runId: z.string().min(1),
  messageDigest: z.string().min(1),
  completedAt: isoDateTimeStringSchema,
});

export type ProbeJobResult = z.infer<typeof probeJobResultSchema>;

/** pg-boss queue defaults for the probe job (retries + short delay for tests). */
export const probeQueueOptions = {
  retryLimit: 5,
  retryDelay: 1,
  retryBackoff: false,
} as const;
