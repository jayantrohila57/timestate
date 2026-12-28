import { forbiddenResponse } from "@timestate/feature-permissions";
import { rpcBase } from "@timestate/packages-rpc";

import { mcpFixtureCallerIsAdmin } from "../../mcp-fixture.utils.js";

export const fixtureRequireAdmin = rpcBase.middleware(async ({ context, next }, _input, done) => {
  if (!mcpFixtureCallerIsAdmin(context.user?.roles)) {
    return done({ output: forbiddenResponse(context) });
  }
  return next();
});
