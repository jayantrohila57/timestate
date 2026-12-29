import type { AiCredentialProvider, Db } from "@timestate/packages-db";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import {
  deleteUserAiCredentialSealed,
  getUserAiCredentialSealed,
  getUserAiCredentialStatus,
  setUserAiCredentialSealed,
} from "@timestate/packages-db";

const version = "v1";
const maximumSecretLength = 4096;

// This is only a trusted server configuration, never a client-supplied encryption key.
function encryptionKey(env?: unknown): Buffer {
  const config = typeof env === "object" && env !== null ? (env as Record<string, unknown>) : {};
  const raw = config["AI_CREDENTIAL_ENCRYPTION_KEY"] ?? process.env["AI_CREDENTIAL_ENCRYPTION_KEY"];
  if (typeof raw !== "string" || !/^[A-Za-z0-9+/]{43}=$/u.test(raw)) {
    throw new Error("AI_CREDENTIAL_ENCRYPTION_UNAVAILABLE");
  }
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32 || key.toString("base64") !== raw) {
    throw new Error("AI_CREDENTIAL_ENCRYPTION_UNAVAILABLE");
  }
  return key;
}

function validateScope(ownerId: string, provider: AiCredentialProvider) {
  if (
    typeof ownerId !== "string" ||
    !ownerId.trim() ||
    (provider !== "google" && provider !== "gateway")
  ) {
    throw new Error("INVALID_AI_CREDENTIAL_SCOPE");
  }
}
function validateSecret(secret: string): void {
  // Provider API keys are nonempty, printable ASCII tokens, not multiline or whitespace-padded.
  if (
    typeof secret !== "string" ||
    secret.length === 0 ||
    secret.length > maximumSecretLength ||
    /[^\x21-\x7e]/u.test(secret)
  ) {
    throw new Error("INVALID_AI_CREDENTIAL");
  }
}

function aad(ownerId: string, provider: AiCredentialProvider) {
  return Buffer.from(JSON.stringify(["timestate-ai-credential", version, ownerId, provider]));
}

function decodePart(raw: string, expectedLength?: number) {
  if (!/^[A-Za-z0-9_-]+$/u.test(raw)) throw new Error("INVALID_SEALED_CREDENTIAL");
  const part = Buffer.from(raw, "base64url");
  if (
    part.toString("base64url") !== raw ||
    (expectedLength != null && part.length !== expectedLength)
  ) {
    throw new Error("INVALID_SEALED_CREDENTIAL");
  }
  return part;
}

/** Encrypt using the trusted server key; the result cannot be moved between users/providers. */
export function sealAiCredential(
  ownerId: string,
  provider: AiCredentialProvider,
  secret: string,
  env?: unknown,
): string {
  validateScope(ownerId, provider);
  validateSecret(secret);
  const key = encryptionKey(env);
  try {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: 16 });
    cipher.setAAD(aad(ownerId, provider));
    const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
    return [version, iv, cipher.getAuthTag(), ciphertext]
      .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
      .join(".");
  } finally {
    key.fill(0);
  }
}

/** Authenticate ciphertext and scope; no plaintext, ciphertext or key is included in errors. */
export function unsealAiCredential(
  ownerId: string,
  provider: AiCredentialProvider,
  sealed: string,
  env?: unknown,
): string {
  validateScope(ownerId, provider);
  const key = encryptionKey(env);
  try {
    const [storedVersion, ivPart, tagPart, ciphertextPart, ...rest] = sealed.split(".");
    if (storedVersion !== version || !ivPart || !tagPart || !ciphertextPart || rest.length) {
      throw new Error("INVALID_SEALED_CREDENTIAL");
    }
    if (ciphertextPart.length > Math.ceil((maximumSecretLength * 4) / 3)) {
      throw new Error("INVALID_SEALED_CREDENTIAL");
    }
    const decipher = createDecipheriv("aes-256-gcm", key, decodePart(ivPart, 12), {
      authTagLength: 16,
    });
    decipher.setAAD(aad(ownerId, provider));
    decipher.setAuthTag(decodePart(tagPart, 16));
    const secret = Buffer.concat([
      decipher.update(decodePart(ciphertextPart)),
      decipher.final(),
    ]).toString("utf8");
    validateSecret(secret);
    return secret;
  } catch {
    throw new Error("AI_CREDENTIAL_DECRYPTION_FAILED");
  } finally {
    key.fill(0);
  }
}

export async function getAiCredentialStatus(
  db: Db,
  ownerId: string,
  provider: AiCredentialProvider,
) {
  validateScope(ownerId, provider);
  return credentialStorage(() => getUserAiCredentialStatus(db, ownerId, provider));
}

async function credentialStorage<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch {
    // Database drivers may include query parameters in errors. Never surface them.
    throw new Error("AI_CREDENTIAL_STORAGE_FAILED");
  }
}

export async function setAiCredential(
  db: Db,
  ownerId: string,
  provider: AiCredentialProvider,
  secret: string,
  env?: unknown,
) {
  const sealed = sealAiCredential(ownerId, provider, secret, env);
  return credentialStorage(() => setUserAiCredentialSealed(db, ownerId, provider, sealed));
}

export async function deleteAiCredential(db: Db, ownerId: string, provider: AiCredentialProvider) {
  validateScope(ownerId, provider);
  return credentialStorage(() => deleteUserAiCredentialSealed(db, ownerId, provider));
}

/** Internal inference only. Never return the value from an API action. */
export async function readAiCredential(
  db: Db,
  ownerId: string,
  provider: AiCredentialProvider,
  env?: unknown,
): Promise<string | null> {
  validateScope(ownerId, provider);
  const sealed = await credentialStorage(() => getUserAiCredentialSealed(db, ownerId, provider));
  return sealed === null ? null : unsealAiCredential(ownerId, provider, sealed, env);
}
