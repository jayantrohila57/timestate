import { z } from "zod";

export const mcpActionExposureSchema = z
  .object({
    enabled: z.literal(true),
    /** Anonymous discovery is explicitly opt-in; all other tools require a granted action. */
    public: z.literal(true).optional(),
    /** MCP tool name; defaults to `resource_operation` style at registration time. */
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    readOnly: z.boolean().optional(),
    /** Override oRPC path segments when module layout is not `[module, operation]`. */
    rpcPath: z.array(z.string().min(1)).min(1).optional(),
  })
  .strict();

export type McpActionExposure = z.infer<typeof mcpActionExposureSchema>;
