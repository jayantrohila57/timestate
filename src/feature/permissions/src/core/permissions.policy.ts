import type { ActionRegistry } from "@timestate/feature-actions";
import type {
  PermissionPolicy,
  PermissionSubject,
  RoleDefinition,
} from "../types/permissions.types.js";

import { roleDefinitionSchema } from "../schema/permissions.schema.js";
import {
  DuplicateRoleError,
  PermissionDeniedError,
  UnknownRegistryPermissionError,
} from "./permissions.errors.js";

type PermissionsFromRoles<TRoles extends readonly RoleDefinition[]> =
  TRoles[number]["permissions"][number];

function validateAgainstRegistry(
  registry: ActionRegistry<string>,
  roles: readonly RoleDefinition[],
): void {
  for (const role of roles) {
    for (const permission of role.permissions) {
      if (!registry.has(permission)) {
        throw new UnknownRegistryPermissionError(permission);
      }
    }
  }
}

function buildRoleIndex(roles: readonly RoleDefinition[]): Map<string, readonly string[]> {
  const byRole = new Map<string, readonly string[]>();
  for (const role of roles) {
    const existing = byRole.get(role.id);
    if (existing !== undefined) {
      throw new DuplicateRoleError(role.id);
    }
    byRole.set(role.id, role.permissions);
  }
  return byRole;
}

/**
 * Validate and freeze a role’s permission list.
 */
export function defineRole<const TId extends string, const TPermissions extends readonly string[]>(
  id: TId,
  permissions: TPermissions,
): RoleDefinition & { id: TId; permissions: TPermissions } {
  return roleDefinitionSchema.parse({ id, permissions }) as RoleDefinition & {
    id: TId;
    permissions: TPermissions;
  };
}

/**
 * Build an in-memory authorization policy from static roles.
 */
export function createPermissionPolicy<const TRoles extends readonly RoleDefinition[]>(options: {
  readonly roles: TRoles;
  readonly registry?: ActionRegistry<string>;
}): PermissionPolicy<PermissionsFromRoles<TRoles>> {
  const parsed: RoleDefinition[] = options.roles.map((role) => roleDefinitionSchema.parse(role));
  if (options.registry !== undefined) {
    validateAgainstRegistry(options.registry, parsed);
  }
  const permissionsByRole = buildRoleIndex(parsed);
  const roleIds = [...permissionsByRole.keys()];

  function permissionsForSubject(subject: PermissionSubject | null | undefined): Set<string> {
    const granted = new Set<string>();
    if (subject === null || subject === undefined) {
      return granted;
    }
    for (const roleId of subject.roles) {
      const permissions = permissionsByRole.get(roleId);
      if (permissions === undefined) {
        continue;
      }
      for (const permission of permissions) {
        granted.add(permission);
      }
    }
    return granted;
  }

  return {
    roleIds,
    can(subject, permission) {
      return permissionsForSubject(subject).has(permission);
    },
    assertCan(subject, permission) {
      if (!permissionsForSubject(subject).has(permission)) {
        throw new PermissionDeniedError(permission, subject?.id);
      }
    },
    capabilities(subject) {
      return [...permissionsForSubject(subject)] as PermissionsFromRoles<TRoles>[];
    },
    hasRole(subject, roleId) {
      if (subject === null || subject === undefined) {
        return false;
      }
      return subject.roles.includes(roleId);
    },
  };
}
