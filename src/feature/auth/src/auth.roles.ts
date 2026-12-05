/** Comma-separated roles on Better Auth `user.role` (Admin plugin). */
export const BETTER_AUTH_DEFAULT_ROLE = "user" as const;

export function parseBetterAuthRoles(role: string | null | undefined): readonly string[] {
  if (role === undefined || role === null || role.trim() === "") {
    return [BETTER_AUTH_DEFAULT_ROLE];
  }

  const roles = role
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  return roles.length > 0 ? roles : [BETTER_AUTH_DEFAULT_ROLE];
}
