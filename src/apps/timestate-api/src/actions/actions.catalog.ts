import { createActionRegistry } from "@timestate/feature/actions";
import { createPermissionPolicy } from "@timestate/feature/permissions";
import { bankActions, bankRoles } from "@timestate/module/bank";
import { healthActions } from "@timestate/module/health";

export const appActionRegistry = createActionRegistry(bankActions, healthActions);

export const appPermissionPolicy = createPermissionPolicy({
  registry: appActionRegistry,
  roles: [...bankRoles],
});

export type AppPermissionId =
  | (typeof bankActions.actions)[number]["id"]
  | (typeof healthActions.actions)[number]["id"];

export function createAppActionCatalog() {
  return {
    actionRegistry: appActionRegistry,
    permissionPolicy: appPermissionPolicy,
  };
}
