export class DuplicateRoleError extends Error {
  readonly roleId: string;

  constructor(roleId: string) {
    super(`Duplicate role id: ${roleId}`);
    this.name = "DuplicateRoleError";
    this.roleId = roleId;
  }
}

export class PermissionDeniedError extends Error {
  readonly permission: string;
  readonly subjectId: string | undefined;

  constructor(permission: string, subjectId: string | undefined) {
    super(`Permission denied: ${permission}`);
    this.name = "PermissionDeniedError";
    this.permission = permission;
    this.subjectId = subjectId;
  }
}

export class UnknownRegistryPermissionError extends Error {
  readonly permission: string;

  constructor(permission: string) {
    super(`Permission not in action registry: ${permission}`);
    this.name = "UnknownRegistryPermissionError";
    this.permission = permission;
  }
}
