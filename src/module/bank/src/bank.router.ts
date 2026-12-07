import type { PermissionPolicy } from "@timestate/feature-permissions";
import { rpcBase } from "@timestate/packages-rpc";
import { createBankRoute } from "./create/create.route.js";
import { listBanksRoute } from "./list/list.route.js";

export type BankRouterDeps = {
  policy: PermissionPolicy;
};

export function createBankRouter(deps: BankRouterDeps) {
  return rpcBase.router({
    create: createBankRoute(deps.policy),
    list: listBanksRoute(deps.policy),
  });
}
