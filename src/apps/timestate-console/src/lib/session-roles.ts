export function sessionHasAdminRole(roles: readonly string[]): boolean {
  return roles.includes("admin");
}
