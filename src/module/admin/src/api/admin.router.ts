import type { PermissionPolicy } from "@timestate/feature-permissions";

import { roleAdminRoutes } from "@timestate/module-role";
import { sessionAdminRoutes } from "@timestate/module-session";
import { userAdminRoutes } from "@timestate/module-user";
import { rpcBase } from "@timestate/packages-rpc";

export function createAdminRouter(policy: PermissionPolicy) {
  return rpcBase.router({
    ...userAdminRoutes(),
    ...roleAdminRoutes(policy),
    ...sessionAdminRoutes(),
  });
}
