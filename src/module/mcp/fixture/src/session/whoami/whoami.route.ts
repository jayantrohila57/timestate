import { mcp } from "@orpc/mcp";

import { timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, runEnvelope } from "@timestate/packages-rpc";

import { MCP_FIXTURE_PROCEDURES, MCP_FIXTURE_TOOL_NAMES } from "../../mcp-fixture.constants.js";
import { whoamiDataSchema, whoamiProcedureInput } from "./whoami.schema.js";
import { whoamiService } from "./whoami.service.js";

export const fixtureWhoamiRoute = publicProcedure
  .meta(
    mcp.tool({
      name: MCP_FIXTURE_TOOL_NAMES.whoami,
      description: "Report whether the MCP caller is authenticated",
      annotations: { readOnlyHint: true },
    }),
  )
  .input(whoamiProcedureInput.clientSchema)
  .output(timestateResponseSchema(whoamiDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: MCP_FIXTURE_PROCEDURES.sessionWhoami },
      whoamiProcedureInput,
      input,
      () => Promise.resolve(whoamiService.read(context)),
    ),
  );
