import {
  FIXTURE_USER_ID_HEADER,
  FIXTURE_USER_ROLES_HEADER,
  type FixtureActor,
} from "@/fixture/bank-fixture-actor";

const STORAGE_KEY = "timestate.fixtureActor";

export type FixtureActorPreset = "admin" | "viewer" | "anonymous";

const presets: Record<Exclude<FixtureActorPreset, "anonymous">, FixtureActor> = {
  admin: { id: "fixture-admin", roles: ["admin"] },
  viewer: { id: "fixture-viewer", roles: ["viewer"] },
};

export function presetToActor(preset: FixtureActorPreset): FixtureActor | null {
  if (preset === "anonymous") {
    return null;
  }
  return presets[preset];
}

export function loadFixtureActorPreset(): FixtureActorPreset {
  if (typeof sessionStorage === "undefined") {
    return "admin";
  }
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (raw === "viewer" || raw === "anonymous" || raw === "admin") {
    return raw;
  }
  return "admin";
}

export function saveFixtureActorPreset(preset: FixtureActorPreset): void {
  sessionStorage.setItem(STORAGE_KEY, preset);
}

export function loadFixtureActor(): FixtureActor | null {
  return presetToActor(loadFixtureActorPreset());
}

export function fixtureActorRequestHeaders(actor: FixtureActor | null): Record<string, string> {
  if (!actor) {
    return {};
  }
  return {
    [FIXTURE_USER_ID_HEADER]: actor.id,
    [FIXTURE_USER_ROLES_HEADER]: actor.roles.join(","),
  };
}
