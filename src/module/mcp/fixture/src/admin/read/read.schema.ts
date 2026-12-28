import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

import { MCP_FIXTURE_ADMIN_READ_SECRET } from "../../mcp-fixture.constants.js";

export const readInputSchema = z.object({});
export const readProcedureInput = rpcProcedureInput({ body: readInputSchema });

export const readDataSchema = z.object({
  secret: z.literal(MCP_FIXTURE_ADMIN_READ_SECRET),
});

export type ReadData = z.infer<typeof readDataSchema>;
