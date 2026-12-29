import type { TimestateAuth } from "@timestate/feature-auth";

import assert from "node:assert/strict";

import { test } from "vitest";

import { success } from "@timestate/packages-errors";

import { createPersonalService } from "./auth.personal.service.js";

const date = new Date("2026-01-01T00:00:00Z");
const session = (id: string, userId: string) => ({
  id,
  userId,
  token: `synthetic-token-${id}`,
  createdAt: date,
  updatedAt: date,
  expiresAt: date,
});
const mock = (authenticated: boolean) =>
  ({
    api: {
      getSession: async () =>
        authenticated
          ? {
              user: {
                id: "u1",
                name: "Synthetic",
                email: "sample@example.com",
                emailVerified: false,
                createdAt: date,
              },
              session: session("current", "u1"),
            }
          : null,
      listSessions: async () => [
        session("current", "u1"),
        session("other", "u1"),
        session("foreign", "u2"),
      ],
    },
  }) as unknown as TimestateAuth;

test("profile only returns allowed personal fields", async () => {
  const result = await createPersonalService(mock(true)).profile({});
  assert.deepEqual(result.data, {
    id: "u1",
    name: "Synthetic",
    email: "sample@example.com",
    emailVerified: false,
    createdAt: date.toISOString(),
  });
});
test("session metadata is owner scoped and token free", async () => {
  const response = await createPersonalService(mock(true)).sessions({});
  assert.equal(response.data?.length, 2);
  assert.equal(response.data?.find((x) => x.id === "current")?.current, true);
  assert.equal(JSON.stringify(response).includes("synthetic-token"), false);
  assert.equal(JSON.stringify(response).includes("foreign"), false);
});
test("revoke rejects own current and foreign sessions, allows own other session", async () => {
  const service = createPersonalService(mock(true));
  const tokens: string[] = [];
  const revoke = async (token: string) => {
    tokens.push(token);
    return success(null);
  };
  assert.equal((await service.revoke({}, "current", revoke)).status, "failed");
  assert.equal((await service.revoke({}, "foreign", revoke)).status, "failed");
  assert.equal((await service.revoke({}, "other", revoke)).status, "success");
  assert.deepEqual(tokens, ["synthetic-token-other"]);
});
test("anonymous callers cannot read or revoke", async () => {
  const service = createPersonalService(mock(false));
  assert.equal((await service.profile({})).error?.code, "UNAUTHORIZED");
  assert.equal((await service.sessions({})).error?.code, "UNAUTHORIZED");
  assert.equal(
    (
      await service.revoke({}, "other", async () => {
        throw new Error("Unexpected revoke");
      })
    ).error?.code,
    "UNAUTHORIZED",
  );
});

test("browser access counts only authenticated browser sessions and does not claim physical devices", async () => {
  const response = await createPersonalService(mock(true)).browserAccess({});
  assert.deepEqual(response.data, {
    sessionCount: 2,
    otherSessionCount: 1,
    physicalDeviceRegistrationAvailable: false,
  });
  assert.equal(
    (await createPersonalService(mock(false)).browserAccess({})).error?.code,
    "UNAUTHORIZED",
  );
});
