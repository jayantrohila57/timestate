import type { Database } from "@timestate/packages-db";
import type { Logger } from "@timestate/packages-logger";
import type { OllamaClient } from "@timestate/packages-ollama";
import type { S3Client } from "@timestate/packages-storage";

/** Authenticated actor — same fields as `PermissionSubject` in feature/permissions. */
export type RpcUser = {
  id: string;
  roles: readonly string[];
};

export type RpcObjectStorage = {
  bucket: string;
  ensureBucket(): Promise<void>;
};

/** Resolved display preferences on the HTTP request (see docs/i18n.md). */
export type RpcRequestDisplay = {
  locale: string;
  currency?: string | undefined;
  timeZone?: string | undefined;
  hour12?: boolean | undefined;
};

/** Per-request RPC context (partial `requestId` filled by middleware). */
export type TimestateRpcContext = {
  env: unknown;
  logger: Logger;
  database: Database;
  s3: S3Client;
  objectStorage: RpcObjectStorage;
  ollama: OllamaClient;
  user: RpcUser | null;
  requestId: string;
  /** Response headers provided by the HTTP adapter. */
  resHeaders?: Headers;
  /** Client IP resolved by the HTTP host. */
  clientIp?: string;
  /** From the incoming HTTP request only — never merge client RPC input. */
  headers: Readonly<Record<string, string>>;
  display: RpcRequestDisplay;
  /** Map stable `error.code` values to locale-aware user copy when the API sets `message`. */
  localizeError: (code: string, fallback: string) => string;
};
