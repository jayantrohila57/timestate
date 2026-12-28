import { rpcBase } from "@timestate/packages-rpc";

import { statsQueryProcedures } from "./stats.query-procedures.js";

export function createStatsRouter() {
  return rpcBase.router({ ...statsQueryProcedures() });
}
