import { rpcBase } from "@timestate/packages-rpc";

import { okRoute } from "./ok/ok.route.js";
import { summaryRoute } from "./summary/summary.route.js";

export const storageRouter = rpcBase.router({
  ok: okRoute,
  summary: summaryRoute,
});
