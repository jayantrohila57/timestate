import { mcp } from "@orpc/mcp";

import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, runEnvelope } from "@timestate/packages-rpc";

import { MCP_FIXTURE_PROCEDURES, MCP_FIXTURE_TOOL_NAMES } from "../../mcp-fixture.constants.js";
import { fixtureRequireAdmin } from "./read.middleware.js";
import { readDataSchema, readProcedureInput } from "./read.schema.js";
import { readService } from "./read.service.js";

export const fixtureAdminReadRoute = authenticatedProcedure
  .use(fixtureRequireAdmin)
  .meta(
    mcp.tool({
      name: MCP_FIXTURE_TOOL_NAMES.adminRead,
      description: "Admin-only fixture read tool",
      annotations: { readOnlyHint: true },
    }),
  )
  .input(readProcedureInput.clientSchema)
  .output(timestateResponseSchema(readDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: MCP_FIXTURE_PROCEDURES.adminRead },
      readProcedureInput,
      input,
      () => Promise.resolve(readService.read()),
    ),
  );
