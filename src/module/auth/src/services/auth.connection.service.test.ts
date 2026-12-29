import type { TimestateAuth } from "@timestate/feature-auth";
import type { Db } from "@timestate/packages-db";
import type {
  ConnectionRepository,
  ConnectionState,
} from "../repositories/auth.connection.repository.js";

import { describe, expect, it, vi } from "vitest";

import { createConnectionService, usableAfterUnlink } from "./auth.connection.service.js";

const db = {} as Db;
const google = { id: "internal-google", provider: "google" };
const github = { id: "internal-github", provider: "github" };
const config = { google: true, github: true, magicLink: false };
function ctx(
  headers: Record<string, string> = {
    cookie: "synthetic=session",
    origin: "https://app.example.test",
  },
) {
  return { db, ownerId: "owner", headers, responseHeaders: new Headers() };
}
function fixture(
  state: ConnectionState,
  overrides: {
    sessionOwner?: string;
    providers?: typeof config;
    response?: Response;
    concurrent?: boolean;
  } = {},
) {
  const calls: { pathname: string; body: unknown }[] = [];
  const ownerReads: string[] = [];
  const auth = {
    api: { getSession: async () => ({ user: { id: overrides.sessionOwner ?? "owner" } }) },
    handler: async (request: Request) => {
      const body = await request.json();
      const pathname = new URL(request.url).pathname;
      calls.push({ pathname, body });
      if (overrides.response) return overrides.response;
      if (pathname.endsWith("/link-social"))
        return Response.json(
          { url: "https://accounts.google.com/o/oauth2/v2/auth?state=synthetic" },
          { headers: { "set-cookie": "test-state=synthetic; HttpOnly; Secure" } },
        );
      return Response.json({ status: true });
    },
  } as unknown as TimestateAuth;
  const repository: ConnectionRepository = {
    read: async (_, ownerId) => {
      ownerReads.push(ownerId);
      return state;
    },
    locked: async (_, ownerId, action) => {
      ownerReads.push(ownerId);
      return overrides.concurrent ? null : action(state);
    },
  };
  const service = createConnectionService(
    auth,
    "https://api.example.test",
    { clientOrigins: ["https://app.example.test"], providers: overrides.providers ?? config },
    repository,
  );
  return { service, calls, ownerReads };
}
const input = { locale: "en-IN", provider: "google" } as const;
describe("explicit social connection mutations", () => {
  it("starts actual SDK linking with safe callback and transfers state cookie, without reporting linked", async () => {
    const { service, calls, ownerReads } = fixture({ emailVerified: true, accounts: [github] });
    const request = ctx();
    const result = await service.link(
      { ...input, returnTo: "https://evil.example.test/steal" },
      request,
    );
    expect(result.status).toBe("success");
    expect(result.data?.url).toContain("accounts.google.com");
    expect(result.message).toBe("Provider authorization started");
    expect(ownerReads).toEqual(["owner"]);
    expect(calls).toEqual([
      {
        pathname: "/api/auth/link-social",
        body: {
          provider: "google",
          callbackURL: "https://app.example.test/en-IN/overview",
          errorCallbackURL: "https://app.example.test/en-IN/overview?authLinkError=1",
          disableRedirect: true,
        },
      },
    ]);
    expect(request.responseHeaders.getSetCookie()).toEqual([
      "test-state=synthetic; HttpOnly; Secure",
    ]);
  });
  it("rejects unverified local email, existing provider, and unconfigured provider before SDK mutation", async () => {
    for (const [state, providers] of [
      [{ emailVerified: false, accounts: [] }, config],
      [{ emailVerified: true, accounts: [google] }, config],
      [
        { emailVerified: true, accounts: [] },
        { ...config, google: false },
      ],
    ] as const) {
      const { service, calls } = fixture(state, { providers });
      expect((await service.link(input, ctx())).status).not.toBe("success");
      expect(calls).toHaveLength(0);
    }
  });
  it("rejects foreign session, missing cookie and external origin before reading owner data", async () => {
    const foreign = fixture(
      { emailVerified: true, accounts: [google, github] },
      { sessionOwner: "someone-else" },
    );
    expect((await foreign.service.link(input, ctx())).status).toBe("failed");
    expect((await foreign.service.unlink("google", ctx())).status).toBe("failed");
    expect(foreign.ownerReads).toHaveLength(0);
    const same = fixture({ emailVerified: true, accounts: [] });
    for (const headers of [
      {},
      { cookie: "synthetic=session", origin: "https://evil.example.test" },
    ])
      expect((await same.service.link(input, ctx(headers))).status).toBe("failed");
    expect(same.calls).toHaveLength(0);
  });
  it("rejects a malicious OAuth redirect and sanitizes provider failures", async () => {
    const malicious = fixture(
      { emailVerified: true, accounts: [] },
      { response: Response.json({ url: "https://accounts.google.com.evil.test" }) },
    );
    expect((await malicious.service.link(input, ctx())).error?.code).toBe("AUTH_UNAVAILABLE");
    const fresh = fixture(
      { emailVerified: true, accounts: [google, github] },
      { response: Response.json({ message: "secrets should not leak" }, { status: 403 }) },
    );
    const result = await fresh.service.unlink("google", ctx());
    expect(result.status).toBe("failed");
    expect(JSON.stringify(result)).not.toContain("secrets");
  });
  it("passes only the authenticated owner's internal account id to native SDK unlink", async () => {
    const { service, calls, ownerReads } = fixture({
      emailVerified: true,
      accounts: [google, github],
    });
    expect((await service.unlink("google", ctx())).status).toBe("success");
    expect(calls).toEqual([
      { pathname: "/api/auth/unlink-account", body: { accountId: google.id } },
    ]);
    expect(ownerReads).toEqual(["owner"]);
  });
  it("fails closed for absent/duplicate provider and last usable sign-in, even with magic enabled if final account row", async () => {
    for (const state of [
      { emailVerified: true, accounts: [github] },
      { emailVerified: true, accounts: [google, google, github] },
      { emailVerified: true, accounts: [google] },
    ]) {
      const { service, calls } = fixture(state, { providers: { ...config, magicLink: true } });
      expect((await service.unlink("google", ctx())).status).toBe("failed");
      expect(calls).toHaveLength(0);
    }
    expect(
      usableAfterUnlink({ emailVerified: true, accounts: [google, github] }, google.id, {
        ...config,
        github: false,
      }),
    ).toBe(false);
    expect(
      usableAfterUnlink({ emailVerified: false, accounts: [google, github] }, google.id, {
        ...config,
        magicLink: true,
      }),
    ).toBe(false);
  });
  it("denies competing distributed lock holder and does not execute native unlink", async () => {
    const { service, calls } = fixture(
      { emailVerified: true, accounts: [google, github] },
      { concurrent: true },
    );
    expect((await service.unlink("google", ctx())).error?.code).toBe("CONFLICT");
    expect(calls).toHaveLength(0);
  });
  it("serializes competing in-process unlinks and rechecks remaining method after first completes", async () => {
    const state = { emailVerified: true, accounts: [google, github] };
    let complete!: () => void;
    const gate = new Promise<void>((resolve) => {
      complete = resolve;
    });
    const handler = vi.fn(async () => {
      await gate;
      state.accounts = [github];
      return Response.json({ status: true });
    });
    const auth = {
      api: { getSession: async () => ({ user: { id: "owner" } }) },
      handler,
    } as unknown as TimestateAuth;
    const repository: ConnectionRepository = {
      read: async () => state,
      locked: async (_, _owner, operation) => operation(state),
    };
    const service = createConnectionService(
      auth,
      "https://api.example.test",
      { providers: config, clientOrigins: ["https://app.example.test"] },
      repository,
    );
    const first = service.unlink("google", ctx());
    await vi.waitFor(() => expect(handler).toHaveBeenCalledOnce());
    expect((await service.unlink("github", ctx())).error?.code).toBe("CONFLICT");
    complete();
    expect((await first).status).toBe("success");
    expect((await service.unlink("github", ctx())).error?.code).toBe("VALIDATION_FAILED");
    expect(handler).toHaveBeenCalledOnce();
  });
});
