import { MCP_FIXTURE_ADMIN_READ_SECRET } from "../../mcp-fixture.constants.js";
import type { ReadData } from "./read.schema.js";

export const readService = {
  read(): ReadData {
    return { secret: MCP_FIXTURE_ADMIN_READ_SECRET };
  },
};
