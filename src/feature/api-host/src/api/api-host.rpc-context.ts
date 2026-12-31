import type { IncomingHttpHeaders } from "node:http";
import type {
  RpcActionRegistry,
  RpcAuditRecorder,
  RpcPermissionPolicy,
  TimestateRpcContext,
} from "@timestate/packages-rpc";
import type { FastifyRequest, RawServerDefault, RouteGenericInterface } from "fastify";
import type { ApiHostRuntime } from "../types/api-host.types.js";

import { randomUUID } from "node:crypto";

import { resolveRpcUser } from "@timestate/feature-auth";
import { createRequestIntl } from "@timestate/feature-intl";
import { currentOperationContext, withSafeSpan } from "@timestate/packages-logger";

const unwiredActionRegistry: RpcActionRegistry = {
  has: () => false,
  require(actionId) {
    throw new Error(`Action registry not wired on this host (${actionId})`);
  },
};

const unwiredPermissionPolicy: RpcPermissionPolicy = {
  can: () => false,
};

const unwiredAuditRecorder: RpcAuditRecorder = {
  record: async () => false,
};

const unwiredEventBus = {
  publish() {
    throw new Error("Event bus not wired on this host");
  },
};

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

/** Build oRPC context from Node HTTP headers (RPC, REST, or MCP). */
export async function createRpcContextFromHttpHeaders(
  runtime: ApiHostRuntime,
  nodeHeaders: IncomingHttpHeaders,
  options?: { clientIp?: string; traceAuth?: boolean },
): Promise<TimestateRpcContext> {
  const resolve = () =>
    resolveRpcUser(runtime.auth, nodeHeaders, runtime.env.AUTH_ALPHA_TEST_EMAIL);
  const user =
    options?.traceAuth === false
      ? await resolve()
      : await withSafeSpan("auth.session.resolve", { module: "auth" }, resolve);
  const headers = normalizeHttpHeaders(nodeHeaders);
  const intl = createRequestIntl(headers);

  return {
    env: runtime.env,
    logger: runtime.logger,
    database: runtime.database,
    s3: runtime.s3,
    objectStorage: runtime.objectStorage,
    ollama: runtime.ollama,
    user,
    requestId: currentOperationContext()?.requestId ?? randomUUID(),
    headers,
    display: intl.display,
    localizeError: intl.localizeError,
    actionRegistry: unwiredActionRegistry,
    permissionPolicy: unwiredPermissionPolicy,
    auditRecorder: unwiredAuditRecorder,
    eventBus: unwiredEventBus,
    ...(options?.clientIp === undefined ? {} : { clientIp: options.clientIp }),
  };
}

type HttpRequest = FastifyRequest<RouteGenericInterface, RawServerDefault>;

export async function createRpcContext(
  runtime: ApiHostRuntime,
  request: HttpRequest,
  traceAuth = true,
): Promise<TimestateRpcContext> {
  const forwarded = request.headers["x-vercel-forwarded-for"];
  const clientIp =
    runtime.env.VERCEL === "1" && typeof forwarded === "string" && !forwarded.includes(",")
      ? forwarded
      : request.ip;
  return createRpcContextFromHttpHeaders(runtime, request.headers, { clientIp, traceAuth });
}
