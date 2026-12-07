import { createActionRegistry } from "@timestate/feature-actions";
import { createPermissionPolicy, defineRole } from "@timestate/feature-permissions";
import { bankActions } from "./bank.actions.js";
import { BANK_ROLES } from "./bank.constants.js";

export const bankActionRegistry = createActionRegistry(bankActions);

export const bankRoles = [
  defineRole(BANK_ROLES.admin, ["create.bank", "list.bank"]),
  defineRole(BANK_ROLES.viewer, ["list.bank"]),
] as const;

export const bankPermissionPolicy = createPermissionPolicy({
  registry: bankActionRegistry,
  roles: bankRoles,
});
