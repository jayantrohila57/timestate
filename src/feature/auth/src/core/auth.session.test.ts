import type { TimestateAuth } from "./auth.server.js";

import { describe, expect, it, vi } from "vitest";

import { BETTER_AUTH_DEFAULT_ROLE } from "./auth.roles.js";
import { resolveRpcUser } from "./auth.session.js";

function authWithSession(session: Awaited<ReturnType<TimestateAuth["api"]["getSession"]>>) {
  return {
    api: {
      getSession: vi.fn().mockResolvedValue(session),
    },
  } as unknown as TimestateAuth;
}

describe("resolveRpcUser", () => {
  it("returns null when session is missing", async () => {
    await expect(resolveRpcUser(authWithSession(null), {})).resolves.toBeNull();
  });

  it("maps user id and roles from Better Auth", async () => {
    const user = await resolveRpcUser(
      authWithSession({
        user: { id: "u1", role: "admin,viewer", banned: false },
        session: { id: "s1" },
      } as never),
      { cookie: "session=1" },
    );
    expect(user).toEqual({ id: "u1", roles: ["admin", "viewer"] });
  });

  it("treats banned users as anonymous", async () => {
    await expect(
      resolveRpcUser(
        authWithSession({
          user: { id: "u1", role: BETTER_AUTH_DEFAULT_ROLE, banned: true },
          session: { id: "s1" },
        } as never),
        {},
      ),
    ).resolves.toBeNull();
  });
});
