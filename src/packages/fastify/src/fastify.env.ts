import { z } from "zod";

/** Listen address for HTTP apps (`PORT`, bind `HOSTNAME`). */
export const fastifyListenEnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4001),
  HOSTNAME: z.string().default("0.0.0.0"),
});

export type FastifyListenEnv = z.infer<typeof fastifyListenEnvSchema>;
