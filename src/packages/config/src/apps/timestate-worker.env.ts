import { z } from "zod";

import { databaseUrlSchema } from "@timestate/packages-db";
import { logLevelSchema } from "@timestate/packages-logger";
import { s3BucketSchema, s3ClientConfigSchema } from "@timestate/packages-storage";

import { defineAppEnv } from "../env.manager.js";

/** `@timestate/timestate-worker` — one schema, one loader (`workerEnv.load`). */
export const workerEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: logLevelSchema.default("info"),
  WORKER_MESSAGE: z.string().min(1).default("hello world"),
  PORT: z.coerce.number().int().positive().default(4002),
  HOSTNAME: z.string().default("0.0.0.0"),
  DATABASE_URL: databaseUrlSchema.default(
    "postgresql://timestate:localdev@localhost:4003/timestate",
  ),
  S3_ENDPOINT: s3ClientConfigSchema.shape.endpoint.default("http://localhost:4004"),
  S3_ACCESS_KEY_ID: s3ClientConfigSchema.shape.accessKeyId.default("timestate"),
  S3_SECRET_ACCESS_KEY: s3ClientConfigSchema.shape.secretAccessKey.default("localdev"),
  S3_REGION: s3ClientConfigSchema.shape.region.default("us-east-1"),
  S3_BUCKET: s3BucketSchema.default("timestate"),
});

export type WorkerEnv = z.infer<typeof workerEnvSchema>;

export const workerEnv = defineAppEnv(workerEnvSchema);
