export type FixtureActor = {
  id: string;
  roles: string[];
};

export const FIXTURE_USER_ID_HEADER = "x-fixture-user-id";
export const FIXTURE_USER_ROLES_HEADER = "x-fixture-user-roles";

export function parseFixtureActorFromHeaders(
  headers: Record<string, string | string[] | undefined>,
): FixtureActor | null {
  const idRaw = headers[FIXTURE_USER_ID_HEADER];
  const rolesRaw = headers[FIXTURE_USER_ROLES_HEADER];
  const id = Array.isArray(idRaw) ? idRaw[0] : idRaw;
  const rolesValue = Array.isArray(rolesRaw) ? rolesRaw[0] : rolesRaw;
  if (!id || !rolesValue) {
    return null;
  }
  const roles = rolesValue
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);
  if (roles.length === 0) {
    return null;
  }
  return { id, roles };
}

export function actorCanList(actor: FixtureActor | null): boolean {
  if (!actor) {
    return false;
  }
  return actor.roles.includes("admin") || actor.roles.includes("viewer");
}

export function actorCanCreate(actor: FixtureActor | null): boolean {
  if (actor === null) {
    return false;
  }
  return actor.roles.includes("admin");
}

export function scopeBanksForActor(actor: FixtureActor, rows: { ownerId: string }[]): typeof rows {
  if (actor.roles.includes("admin")) {
    return rows;
  }
  return rows.filter((row) => row.ownerId === actor.id);
}
