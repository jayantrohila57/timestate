import type { z } from "zod";
import type { s3ClientConfigSchema } from "./storage.env.js";

export type S3ClientConfig = z.infer<typeof s3ClientConfigSchema>;

export type { S3Client } from "@aws-sdk/client-s3";
