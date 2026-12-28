import { rpcBase } from "@timestate/packages-rpc";

import { whoamiRoute } from "./whoami/whoami.route.js";

export const sessionRouter = rpcBase.router({
  whoami: whoamiRoute,
});
