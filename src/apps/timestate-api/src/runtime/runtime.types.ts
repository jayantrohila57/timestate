import type { ActionRegistry } from "@timestate/feature/actions";
import type { ApiHostRuntime } from "@timestate/feature/api-host";
import type { AuditRecorder } from "@timestate/feature/audit";
import type { PermissionPolicy } from "@timestate/feature/permissions";
import type { TimestateRpcContext } from "@timestate/packages/rpc";
import type { AppPermissionId } from "@/actions/actions.catalog.js";
import type { AppEventsRuntime } from "@/events/events.wiring.js";

export type AppPolicyServices = {
  readonly actionRegistry: ActionRegistry<AppPermissionId>;
  readonly permissionPolicy: PermissionPolicy<AppPermissionId>;
  readonly auditRecorder: AuditRecorder;
};

export type AppEventsServices = {
  readonly events: AppEventsRuntime;
};

export type TimestateApiRuntime = ApiHostRuntime &
  AppPolicyServices &
  AppEventsServices & {
    importWorkflowDispatcher?: TimestateRpcContext["importWorkflowDispatcher"];
  };
