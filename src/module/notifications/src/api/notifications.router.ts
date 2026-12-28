import { rpcBase } from "@timestate/packages-rpc";

import { notificationsMutationProcedures } from "./notifications.mutation-procedures.js";
import { notificationsQueryProcedures } from "./notifications.query-procedures.js";

export function createNotificationsRouter() {
  return rpcBase.router({
    ...notificationsQueryProcedures(),
    ...notificationsMutationProcedures(),
  });
}
