import { rpcBase } from "@timestate/packages-rpc";

import { fixtureAdminReadRoute } from "./admin/read/read.route.js";
import { fixtureInternalPingRoute } from "./internal/ping/ping.route.js";
import { fixtureWhoamiRoute } from "./session/whoami/whoami.route.js";

export function createMcpFixtureRouter() {
  return rpcBase.router({
    fixture: rpcBase.router({
      session: rpcBase.router({ whoami: fixtureWhoamiRoute }),
      admin: rpcBase.router({ read: fixtureAdminReadRoute }),
      internal: rpcBase.router({ ping: fixtureInternalPingRoute }),
    }),
  });
}
