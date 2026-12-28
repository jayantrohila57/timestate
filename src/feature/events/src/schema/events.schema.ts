import type { ZodType } from "zod";

import { z } from "zod";

/** `resource.verb` — lowercase segments, at least two parts. */
export const eventIdSchema = z
  .string()
  .regex(
    /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/,
    "Event id must be resource.verb (lowercase segments)",
  );

const segmentSchema = z.string().regex(/^[a-z][a-z0-9]*$/, "Use lowercase alphanumeric segments");

function isZodType(value: unknown): value is ZodType {
  return typeof value === "object" && value !== null && "safeParse" in value;
}

export const eventDefinitionSchema = z
  .object({
    id: eventIdSchema,
    name: z.string().min(1),
    description: z.string().min(1),
    resource: segmentSchema,
    verb: segmentSchema,
    payload: z.custom<ZodType>(isZodType, "payload must be a Zod schema"),
  })
  .superRefine((value, ctx) => {
    const expectedId = `${value.resource}.${value.verb}`;
    if (value.id !== expectedId) {
      ctx.addIssue({
        code: "custom",
        message: `id must be ${expectedId} (resource.verb)`,
        path: ["id"],
      });
    }
  });
