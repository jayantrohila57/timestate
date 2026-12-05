import type { IncomingMessage } from "node:http";
import type { ObjectStorageService } from "@timestate/feature/object-storage";
import type { Database } from "@timestate/packages/db";
import type { Logger } from "@timestate/packages/logger";
import type { OllamaClient } from "@timestate/packages/ollama";
import { readRpcRequestHeaders, type TimestateRpcContext } from "@timestate/packages/rpc";
import type { S3Client } from "@timestate/packages/storage";
import type { Env } from "@/env.js";

export type WebRpcDeps = {
  env: Env;
  logger: Logger;
  database: Database;
  s3: S3Client;
  objectStorage: ObjectStorageService;
  ollama: OllamaClient;
};

export function createWebRpcContext(
  deps: WebRpcDeps,
  request: IncomingMessage,
): TimestateRpcContext {
  return {
    env: deps.env,
    logger: deps.logger,
    database: deps.database,
    s3: deps.s3,
    objectStorage: deps.objectStorage,
    ollama: deps.ollama,
    user: null,
    requestId: "",
    headers: readRpcRequestHeaders(request),
  };
}
