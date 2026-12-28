import { rpcBase } from "@timestate/packages/rpc";

import { invokeRoute } from "./invoke/invoke.route.js";

export const wiringFixtureRouter = rpcBase.router({
  fixture: rpcBase.router({
    invoke: invokeRoute,
  }),
});
