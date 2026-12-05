import { z } from "zod";

export const s3EndpointSchema = z.string().url();

export const s3BucketSchema = z.string().min(1);

export const s3ClientConfigSchema = z.object({
  endpoint: s3EndpointSchema,
  region: z.string().min(1).default("us-east-1"),
  accessKeyId: z.string().min(1),
  secretAccessKey: z.string().min(1),
  forcePathStyle: z.boolean().default(true),
});

export type S3ClientConfig = z.infer<typeof s3ClientConfigSchema>;
