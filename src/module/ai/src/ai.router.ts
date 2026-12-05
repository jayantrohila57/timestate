import { rpcBase } from "@timestate/packages-rpc";
import { healthRoute } from "./health/health.route.js";

export const aiRouter = rpcBase.router({
  health: healthRoute,
});
