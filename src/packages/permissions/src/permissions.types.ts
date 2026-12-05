import type { ActionId } from "@timestate/packages-actions";
import type { z } from "zod";
import type { roleDefinitionSchema } from "./permissions.schema.js";

/** Same as {@link ActionId} — one permission per action. */
export type PermissionId = ActionId;

export type RoleDefinition = z.output<typeof roleDefinitionSchema>;

export type RoleDefinitionInput = z.input<typeof roleDefinitionSchema>;

/** Actor for authorization checks — populated by auth middleware later. */
export type PermissionSubject = {
  readonly id: string;
  readonly roles: readonly string[];
};

export type PermissionPolicy<TPermissionId extends string = PermissionId> = {
  readonly roleIds: readonly string[];
  can(subject: PermissionSubject | null | undefined, permission: TPermissionId): boolean;
  assertCan(subject: PermissionSubject | null | undefined, permission: TPermissionId): void;
  capabilities(subject: PermissionSubject | null | undefined): readonly TPermissionId[];
  hasRole(subject: PermissionSubject | null | undefined, roleId: string): boolean;
};
