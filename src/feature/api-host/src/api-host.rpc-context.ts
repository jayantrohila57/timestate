import type { IncomingHttpHeaders } from "node:http";
import { resolveRpcUser } from "@timestate/feature-auth";
import { createRequestIntl } from "@timestate/feature-intl";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { FastifyRequest, RawServerDefault, RouteGenericInterface } from "fastify";
import type { ApiHostRuntime } from "./api-host.types.js";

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

async function buildRpcContext(
  runtime: ApiHostRuntime,
  nodeHeaders: IncomingHttpHeaders,
): Promise<TimestateRpcContext> {
  const user = await resolveRpcUser(runtime.auth, nodeHeaders);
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
    requestId: "",
    headers,
    display: intl.display,
    localizeError: intl.localizeError,
  };
}

type HttpRequest = FastifyRequest<RouteGenericInterface, RawServerDefault>;

export async function createRpcContext(
  runtime: ApiHostRuntime,
  request: HttpRequest,
): Promise<TimestateRpcContext> {
  const context = await buildRpcContext(runtime, request.headers);
  return { ...context, clientIp: request.ip };
}
