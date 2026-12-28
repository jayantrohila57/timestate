import { mcp } from "@orpc/mcp";

import { timestateResponseSchema } from "@timestate/packages-errors";
import { publicProcedure, runEnvelope } from "@timestate/packages-rpc";

import { MCP_FIXTURE_PROCEDURES, MCP_FIXTURE_TOOL_NAMES } from "../../mcp-fixture.constants.js";
import { pingDataSchema, pingProcedureInput } from "./ping.schema.js";
import { pingService } from "./ping.service.js";

/** Has MCP meta but is omitted from the action-registry allowlist. */
export const fixtureInternalPingRoute = publicProcedure
  .meta(
    mcp.tool({
      name: MCP_FIXTURE_TOOL_NAMES.internalPing,
      description: "Must not appear in MCP discovery",
      annotations: { readOnlyHint: true },
    }),
  )
  .input(pingProcedureInput.clientSchema)
  .output(timestateResponseSchema(pingDataSchema))
  .handler(({ context, input }) =>
    runEnvelope(
      context,
      { procedure: MCP_FIXTURE_PROCEDURES.internalPing },
      pingProcedureInput,
      input,
      () => Promise.resolve(pingService.ping()),
    ),
  );
