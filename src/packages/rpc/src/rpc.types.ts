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

/** Minimal registry surface on RPC context (full type in feature/actions). */
export type RpcActionRegistry = {
  has(id: string): boolean;
  require(id: string): { readonly id: string; readonly audit: boolean };
};

/** Minimal permission policy surface (full type in feature/permissions). */
export type RpcPermissionPolicy = {
  can(subject: RpcUser | null | undefined, permission: string): boolean;
};

export type RpcAuditRecordInput = {
  readonly actionId: string;
  readonly actorId?: string;
  readonly executionId?: string;
  readonly targetType?: string;
  readonly targetId?: string;
  readonly metadata?: Record<string, unknown>;
  readonly occurredAt?: Date;
};

/** Minimal audit recorder surface (full type in feature/audit). */
export type RpcAuditRecorder = {
  record(input: RpcAuditRecordInput): Promise<boolean>;
};

/** Minimal domain event bus surface (full type in feature/events). */
export type RpcEventBus = {
  publish(id: string, payload: Record<string, unknown>, meta?: Record<string, unknown>): unknown;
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
  /** OAuth scopes apply only to bearer-authenticated MCP requests. */
  mcpScopes?: readonly string[];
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
  actionRegistry: RpcActionRegistry;
  permissionPolicy: RpcPermissionPolicy;
  auditRecorder: RpcAuditRecorder;
  eventBus: RpcEventBus;
};
