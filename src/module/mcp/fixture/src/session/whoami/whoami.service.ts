import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { WhoamiData } from "./whoami.schema.js";

import { mcpFixtureWhoamiData } from "../../mcp-fixture.utils.js";

export const whoamiService = {
  read(context: TimestateRpcContext): WhoamiData {
    return mcpFixtureWhoamiData(context);
  },
};
