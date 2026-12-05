import { rpcBase } from "@timestate/packages-rpc";
import { healthRoute } from "./health/health.route.js";
import { pingRoute } from "./ping/ping.route.js";

export const systemRouter = rpcBase.router({
  ping: pingRoute,
  health: healthRoute,
});
