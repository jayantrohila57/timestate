import type { Db } from "@timestate/packages-db";

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  deleteUserAiCredentialSealed,
  getUserAiCredentialSealed,
  getUserAiCredentialStatus,
  setUserAiCredentialSealed,
} from "@timestate/packages-db";

import {
  deleteAiCredential,
  getAiCredentialStatus,
  readAiCredential,
  sealAiCredential,
  setAiCredential,
  unsealAiCredential,
} from "./provider.credentials.js";

vi.mock("@timestate/packages-db", () => ({
  deleteUserAiCredentialSealed: vi.fn(),
  getUserAiCredentialSealed: vi.fn(),
  getUserAiCredentialStatus: vi.fn(),
  setUserAiCredentialSealed: vi.fn(),
}));

const env = { AI_CREDENTIAL_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64") };
const otherEnv = { AI_CREDENTIAL_ENCRYPTION_KEY: Buffer.alloc(32, 8).toString("base64") };
const secret = "synthetic-test-credential-only";
const owner = "test-owner";
const db = {} as Db;

beforeEach(() => vi.resetAllMocks());

describe("credential encryption", () => {
  it("round trips with randomized IVs and no plaintext in storage", () => {
    const a = sealAiCredential(owner, "google", secret, env);
    const b = sealAiCredential(owner, "google", secret, env);
    expect(a).not.toBe(b);
    expect(a).not.toContain(secret);
    expect(unsealAiCredential(owner, "google", a, env)).toBe(secret);
    expect(unsealAiCredential(owner, "google", b, env)).toBe(secret);
  });
  it("rejects tampered ciphertext, wrong owner, provider or encryption key", () => {
    const sealed = sealAiCredential(owner, "google", secret, env);
    const [version, iv, tag, ciphertext] = sealed.split(".");
    const bytes = Buffer.from(ciphertext ?? "", "base64url");
    bytes[0] = (bytes[0] ?? 0) ^ 1;
    const altered = [version, iv, tag, bytes.toString("base64url")].join(".");
    expect(() => unsealAiCredential(owner, "google", altered, env)).toThrow(
      "AI_CREDENTIAL_DECRYPTION_FAILED",
    );
    expect(() => unsealAiCredential("other-owner", "google", sealed, env)).toThrow(
      "AI_CREDENTIAL_DECRYPTION_FAILED",
    );
    expect(() => unsealAiCredential(owner, "gateway", sealed, env)).toThrow(
      "AI_CREDENTIAL_DECRYPTION_FAILED",
    );
    expect(() => unsealAiCredential(owner, "google", sealed, otherEnv)).toThrow(
      "AI_CREDENTIAL_DECRYPTION_FAILED",
    );
  });
  it.each(["", "  ", "key with spaces", "key\n", "x".repeat(4097)])(
    "rejects invalid credentials without leaking their values",
    (value) => {
      expect(() => sealAiCredential(owner, "google", value, env)).toThrow("INVALID_AI_CREDENTIAL");
    },
  );
  it.each(["", "not-base64", Buffer.alloc(31).toString("base64")])(
    "rejects invalid encryption key configuration",
    (value) => {
      expect(() =>
        sealAiCredential(owner, "gateway", secret, { AI_CREDENTIAL_ENCRYPTION_KEY: value }),
      ).toThrow("AI_CREDENTIAL_ENCRYPTION_UNAVAILABLE");
    },
  );
  it("rejects invalid owner scope and malformed ciphertext", () => {
    expect(() => sealAiCredential(" ", "google", secret, env)).toThrow(
      "INVALID_AI_CREDENTIAL_SCOPE",
    );
    expect(() => unsealAiCredential(owner, "google", "invalid", env)).toThrow(
      "AI_CREDENTIAL_DECRYPTION_FAILED",
    );
  });
});

describe("owner-scoped credential operations", () => {
  it("writes only encrypted credential and returns status", async () => {
    const updatedAt = new Date();
    vi.mocked(setUserAiCredentialSealed).mockResolvedValue({ configured: true, updatedAt });
    expect(await setAiCredential(db, owner, "gateway", secret, env)).toEqual({
      configured: true,
      updatedAt,
    });
    const [calledDb, calledOwner, calledProvider, sealed] =
      vi.mocked(setUserAiCredentialSealed).mock.calls[0] ?? [];
    expect([calledDb, calledOwner, calledProvider]).toEqual([db, owner, "gateway"]);
    expect(sealed).not.toContain(secret);
    expect(unsealAiCredential(owner, "gateway", sealed ?? "", env)).toBe(secret);
  });
  it("reads status without requesting ciphertext", async () => {
    vi.mocked(getUserAiCredentialStatus).mockResolvedValue({ configured: false, updatedAt: null });
    expect(await getAiCredentialStatus(db, owner, "google")).toEqual({
      configured: false,
      updatedAt: null,
    });
    expect(getUserAiCredentialStatus).toHaveBeenCalledWith(db, owner, "google");
    expect(getUserAiCredentialSealed).not.toHaveBeenCalled();
  });
  it("reads only the scoped encrypted value or null", async () => {
    vi.mocked(getUserAiCredentialSealed)
      .mockResolvedValueOnce(sealAiCredential(owner, "google", secret, env))
      .mockResolvedValueOnce(null);
    expect(await readAiCredential(db, owner, "google", env)).toBe(secret);
    expect(await readAiCredential(db, owner, "gateway", env)).toBeNull();
    expect(getUserAiCredentialSealed).toHaveBeenNthCalledWith(1, db, owner, "google");
    expect(getUserAiCredentialSealed).toHaveBeenNthCalledWith(2, db, owner, "gateway");
  });
  it("sanitizes storage errors and avoids writes for invalid credentials", async () => {
    await expect(setAiCredential(db, owner, "gateway", "key\n", env)).rejects.toThrow(
      "INVALID_AI_CREDENTIAL",
    );
    expect(setUserAiCredentialSealed).not.toHaveBeenCalled();
    vi.mocked(setUserAiCredentialSealed).mockRejectedValue(
      new Error("sensitive driver parameters"),
    );
    await expect(setAiCredential(db, owner, "gateway", secret, env)).rejects.toThrow(
      "AI_CREDENTIAL_STORAGE_FAILED",
    );
  });
  it("deletes only the requested owner's provider", async () => {
    vi.mocked(deleteUserAiCredentialSealed).mockResolvedValue({
      configured: false,
      updatedAt: null,
    });
    expect(await deleteAiCredential(db, owner, "gateway")).toEqual({
      configured: false,
      updatedAt: null,
    });
    expect(deleteUserAiCredentialSealed).toHaveBeenCalledWith(db, owner, "gateway");
  });
});
