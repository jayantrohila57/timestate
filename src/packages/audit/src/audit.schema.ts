import { actionIdSchema } from "@timestate/packages-actions";
import { z } from "zod";

export const auditRecordInputSchema = z.object({
  actionId: actionIdSchema,
  occurredAt: z.date().optional(),
  actorId: z.string().min(1).optional(),
  executionId: z.string().min(1).optional(),
  targetType: z.string().min(1).optional(),
  targetId: z.string().min(1).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
