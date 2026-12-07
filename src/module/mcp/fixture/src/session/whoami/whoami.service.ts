import type { TimestateRpcContext } from "@timestate/packages-rpc";
import { mcpFixtureWhoamiData } from "../../mcp-fixture.utils.js";
import type { WhoamiData } from "./whoami.schema.js";

export const whoamiService = {
  read(context: TimestateRpcContext): WhoamiData {
    return mcpFixtureWhoamiData(context);
  },
};
