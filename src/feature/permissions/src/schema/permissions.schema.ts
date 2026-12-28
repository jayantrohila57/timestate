import { z } from "zod";

import { actionIdSchema } from "@timestate/feature-actions";

const roleIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, "Role id must be lowercase kebab-case");

export const roleDefinitionSchema = z.object({
  id: roleIdSchema,
  permissions: z.array(actionIdSchema).readonly(),
});
