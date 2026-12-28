import type { ApiHostRuntime } from "@timestate/feature/api-host";
import type { AppPolicyServices } from "./runtime.types.js";

import { createAuditRecorder, createDrizzleAuditStore } from "@timestate/feature/audit";

import { createAppActionCatalog } from "@/actions/actions.catalog.js";

export function attachAppPolicyServices(base: ApiHostRuntime): ApiHostRuntime & AppPolicyServices {
  const catalog = createAppActionCatalog();
  const auditStore = createDrizzleAuditStore(base.database.db);
  const auditRecorder = createAuditRecorder({
    store: auditStore,
    registry: catalog.actionRegistry,
  });

  return {
    ...base,
    actionRegistry: catalog.actionRegistry,
    permissionPolicy: catalog.permissionPolicy,
    auditRecorder,
  };
}
