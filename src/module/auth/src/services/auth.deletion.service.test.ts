import type { TimestateAuth } from "@timestate/feature-auth";
import type { Db } from "@timestate/packages-db";
import type { AccountDeletionRequestRecord } from "../schema/auth.deletion.schema.js";

import { describe, expect, it, vi } from "vitest";

import { ACCOUNT_DELETION_CONFIRMATION, deletionInputs } from "../schema/auth.deletion.schema.js";
import { createAccountDeletionService } from "./auth.deletion.service.js";

const now = new Date("2026-12-29T10:00:00.000Z");
const db = {} as Db;
const ownerId = "synthetic-owner";
const id = "c45a9db2-bd58-4b63-aaca-27ddd389f301";
const pending: AccountDeletionRequestRecord = {
  id,
  status: "pending",
  requestedAt: now.toISOString(),
  canceledAt: null,
};
const canceled: AccountDeletionRequestRecord = {
  ...pending,
  status: "canceled",
  canceledAt: now.toISOString(),
};
const inventory = { fileRecords: 3, folderRecords: 4, uploadRecords: 5, uploadChunkRecords: 6 };
const ctx = {
  db,
  ownerId,
  headers: { cookie: "synthetic=session", origin: "https://app.example.test" },
};
function fixture(
  overrides: {
    user?: { id: string; banned?: boolean };
    createdAt?: Date;
    expiresAt?: Date;
    impersonatedBy?: string;
    absent?: boolean;
  } = {},
) {
  const getSession = vi.fn(async () =>
    overrides.absent
      ? null
      : {
          user: overrides.user ?? { id: ownerId },
          session: {
            createdAt: overrides.createdAt ?? now,
            expiresAt: overrides.expiresAt ?? new Date(now.getTime() + 60_000),
            impersonatedBy: overrides.impersonatedBy,
          },
        },
  );
  const auth = { api: { getSession } } as unknown as TimestateAuth;
  const repo = {
    overview: vi.fn(async () => ({ request: null, inventory })),
    request: vi.fn(async () => pending),
    cancel: vi.fn(async (_db: Db, _ownerId: string, requestId: string) =>
      requestId === id ? canceled : null,
    ),
  };
  const service = createAccountDeletionService(
    auth,
    "https://api.example.test",
    {
      clientOrigins: ["https://app.example.test"],
    },
    repo,
    () => now,
  );
  return { service, repo, getSession };
}
describe("account deletion request lifecycle (synthetic only)", () => {
  it("reads owner record counts and reports that erasure is unavailable", async () => {
    const { service, repo, getSession } = fixture();
    expect(await service.overview(ctx)).toMatchObject({
      status: "success",
      data: {
        request: null,
        inventory,
        erasureAvailable: false,
        freshSession: true,
      },
    });
    expect(repo.overview).toHaveBeenCalledWith(db, ownerId);
    expect(repo.request).not.toHaveBeenCalled();
    expect(getSession).toHaveBeenCalledWith(
      expect.objectContaining({ query: { disableCookieCache: true, disableRefresh: true } }),
    );
  });
  it("records only a request after exact phrase and fresh owner session", async () => {
    const { service, repo } = fixture();
    expect((await service.request("delete", ctx)).status).toBe("failed");
    expect((await service.request(`${ACCOUNT_DELETION_CONFIRMATION} `, ctx)).status).toBe("failed");
    expect(repo.request).not.toHaveBeenCalled();
    const response = await service.request(ACCOUNT_DELETION_CONFIRMATION, ctx);
    expect(response).toMatchObject({ status: "success", data: pending });
    expect(response.message).toContain("no data has been deleted");
    expect(repo.request).toHaveBeenCalledWith(db, ownerId, now);
    expect(repo.cancel).not.toHaveBeenCalled();
  });
  it.each([
    { absent: true },
    { user: { id: "foreign-owner" } },
    { user: { id: ownerId, banned: true } },
    { impersonatedBy: "admin" },
    { expiresAt: now },
  ])("rejects invalid browser identity before any database call: %j", async (overrides) => {
    const { service, repo } = fixture(overrides);
    expect((await service.overview(ctx)).status).toBe("failed");
    expect((await service.request(ACCOUNT_DELETION_CONFIRMATION, ctx)).status).toBe("failed");
    expect((await service.cancel(id, ctx)).status).toBe("failed");
    expect(repo.overview).not.toHaveBeenCalled();
    expect(repo.request).not.toHaveBeenCalled();
    expect(repo.cancel).not.toHaveBeenCalled();
  });
  it.each([
    {},
    { cookie: "synthetic=session" },
    { cookie: "synthetic=session", origin: "https://evil.example.test" },
    { origin: "https://app.example.test" },
  ])("rejects mutation without a trusted browser origin and cookie: %j", async (headers) => {
    const { service, getSession, repo } = fixture();
    expect((await service.request(ACCOUNT_DELETION_CONFIRMATION, { ...ctx, headers })).status).toBe(
      "failed",
    );
    expect((await service.cancel(id, { ...ctx, headers })).status).toBe("failed");
    expect(getSession).not.toHaveBeenCalled();
    expect(repo.request).not.toHaveBeenCalled();
    expect(repo.cancel).not.toHaveBeenCalled();
  });
  it("rejects MCP requests even when a cookie is offered", async () => {
    const { service, getSession } = fixture();
    const mcp = { ...ctx, mcpScopes: ["mcp:read"] };
    expect((await service.overview(mcp)).status).toBe("failed");
    expect((await service.request(ACCOUNT_DELETION_CONFIRMATION, mcp)).status).toBe("failed");
    expect((await service.cancel(id, mcp)).status).toBe("failed");
    expect(getSession).not.toHaveBeenCalled();
  });
  it.each([new Date(now.getTime() - 300_001), new Date(now.getTime() + 1)])(
    "requires real recent sign-in, but permits cancellation using an active older session",
    async (createdAt) => {
      const { service, repo } = fixture({ createdAt });
      expect(await service.overview(ctx)).toMatchObject({
        status: "success",
        data: { freshSession: false },
      });
      expect((await service.request(ACCOUNT_DELETION_CONFIRMATION, ctx)).status).toBe("failed");
      expect(repo.request).not.toHaveBeenCalled();
      expect(await service.cancel(id, ctx)).toMatchObject({ status: "success", data: canceled });
      expect(repo.cancel).toHaveBeenCalledWith(db, ownerId, id, now);
    },
  );
  it("does not cancel an unknown or foreign request id", async () => {
    const { service, repo } = fixture();
    const foreignId = "4a02eb55-c55a-4a89-99b2-81552a587a99";
    expect((await service.cancel(foreignId, ctx)).error?.code).toBe("NOT_FOUND");
    expect(repo.cancel).toHaveBeenCalledWith(db, ownerId, foreignId, now);
  });
  it("strictly validates typed phrase and prohibits client-supplied owner", () => {
    const input = { query: {}, params: {}, body: { confirmation: ACCOUNT_DELETION_CONFIRMATION } };
    expect(deletionInputs.request.schema.safeParse(input).success).toBe(true);
    expect(
      deletionInputs.request.schema.safeParse({ ...input, body: { confirmation: "DELETE" } })
        .success,
    ).toBe(false);
    expect(
      deletionInputs.request.schema.safeParse({
        ...input,
        body: { ...input.body, ownerId: "victim" },
      }).success,
    ).toBe(false);
  });
});
