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
};
