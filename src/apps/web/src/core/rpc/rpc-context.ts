import type { IncomingHttpHeaders } from "node:http";
import { resolveRpcUser, type TimestateAuth } from "@timestate/feature/auth";
import type { ObjectStorageService } from "@timestate/feature/object-storage";
import type { Database } from "@timestate/packages/db";
import type { Logger } from "@timestate/packages/logger";
import type { OllamaClient } from "@timestate/packages/ollama";
import type { TimestateRpcContext } from "@timestate/packages/rpc";
import type { S3Client } from "@timestate/packages/storage";
import type { Env } from "@/core/env/env";

export type RpcDeps = {
  env: Env;
  logger: Logger;
  database: Database;
  s3: S3Client;
  objectStorage: ObjectStorageService;
  ollama: OllamaClient;
  auth: TimestateAuth;
};

function headersFromRequest(request: Request): IncomingHttpHeaders {
  const headers: IncomingHttpHeaders = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });
  return headers;
}

function normalizeHttpHeaders(raw: IncomingHttpHeaders): Readonly<Record<string, string>> {
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) {
      continue;
    }
    headers[key.toLowerCase()] = Array.isArray(value) ? value.join(", ") : value;
  }
  return headers;
}

export async function createRpcContext(
  deps: RpcDeps,
  request: Request,
): Promise<TimestateRpcContext> {
  const nodeHeaders = headersFromRequest(request);
  return buildRpcContext(deps, nodeHeaders);
}

/** Build RPC context from Next `headers()` (server-side client, no HTTP round-trip). */
export async function createRpcContextFromHeaders(
  deps: RpcDeps,
  headerList: Headers,
): Promise<TimestateRpcContext> {
  const nodeHeaders: IncomingHttpHeaders = {};
  headerList.forEach((value, key) => {
    nodeHeaders[key] = value;
  });
  return buildRpcContext(deps, nodeHeaders);
}

async function buildRpcContext(
  deps: RpcDeps,
  nodeHeaders: IncomingHttpHeaders,
): Promise<TimestateRpcContext> {
  const user = await resolveRpcUser(deps.auth, nodeHeaders);

  return {
    env: deps.env,
    logger: deps.logger,
    database: deps.database,
    s3: deps.s3,
    objectStorage: deps.objectStorage,
    ollama: deps.ollama,
    user,
    requestId: "",
    headers: normalizeHttpHeaders(nodeHeaders),
  };
}
