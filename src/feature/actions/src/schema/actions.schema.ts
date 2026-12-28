import { z } from "zod";

import { mcpActionExposureSchema } from "../api/actions.mcp.schema.js";

/** `verb.resource` — lowercase segments, at least two parts. */
export const actionIdSchema = z
  .string()
  .regex(
    /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/,
    "Action id must be verb.resource (lowercase segments)",
  );

const segmentSchema = z.string().regex(/^[a-z][a-z0-9]*$/, "Use lowercase alphanumeric segments");

export const actionDefinitionSchema = z
  .object({
    id: actionIdSchema,
    name: z.string().min(1),
    description: z.string().min(1),
    resource: segmentSchema,
    operation: segmentSchema,
    permission: z.string().min(1).optional(),
    audit: z.boolean(),
    mcp: mcpActionExposureSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const expectedId = `${value.operation}.${value.resource}`;
    if (value.id !== expectedId) {
      ctx.addIssue({
        code: "custom",
        message: `id must be ${expectedId} (operation.resource)`,
        path: ["id"],
      });
    }
    const permission = value.permission ?? value.id;
    if (permission !== value.id) {
      ctx.addIssue({
        code: "custom",
        message: "permission must match id",
        path: ["permission"],
      });
    }
  })
  .transform((value) => ({
    ...value,
    permission: value.permission ?? value.id,
  }));
