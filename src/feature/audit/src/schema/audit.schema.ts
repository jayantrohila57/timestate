import { z } from "zod";

import { actionIdSchema } from "@timestate/feature-actions";

export const auditRecordInputSchema = z.object({
  actionId: actionIdSchema,
  occurredAt: z.date().optional(),
  actorId: z.string().min(1).optional(),
  executionId: z.string().min(1).optional(),
  targetType: z.string().min(1).optional(),
  targetId: z.string().min(1).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
