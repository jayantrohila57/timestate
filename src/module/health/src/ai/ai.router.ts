import { rpcBase } from "@timestate/packages-rpc";

import { okRoute } from "./ok/ok.route.js";
import { summaryRoute } from "./summary/summary.route.js";

export const aiRouter = rpcBase.router({
  ok: okRoute,
  summary: summaryRoute,
});
