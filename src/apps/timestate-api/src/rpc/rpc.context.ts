import type { IncomingHttpHeaders } from "node:http";
import type { TimestateRpcContext } from "@timestate/packages/rpc";
import type { FastifyRequest } from "fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import {
  createRpcContext as createBaseRpcContext,
  createRpcContextFromHttpHeaders,
} from "@timestate/feature/api-host";

function attachAppRpcServices(
  runtime: TimestateApiRuntime,
  base: TimestateRpcContext,
): TimestateRpcContext {
  return {
    ...base,
    actionRegistry: runtime.actionRegistry,
    permissionPolicy: runtime.permissionPolicy,
    auditRecorder: runtime.auditRecorder,
    eventBus: runtime.events.eventBus,
    ...(runtime.importWorkflowDispatcher
      ? { importWorkflowDispatcher: runtime.importWorkflowDispatcher }
      : {}),
  };
}

export async function createTimestateRpcContextFromHttpHeaders(
  runtime: TimestateApiRuntime,
  nodeHeaders: IncomingHttpHeaders,
  options?: { clientIp?: string },
): Promise<TimestateRpcContext> {
  const base = await createRpcContextFromHttpHeaders(runtime, nodeHeaders, options);
  return attachAppRpcServices(runtime, base);
}

export async function createTimestateRpcContext(
  runtime: TimestateApiRuntime,
  request: FastifyRequest,
  traceAuth = true,
): Promise<TimestateRpcContext> {
  const base = await createBaseRpcContext(runtime, request, traceAuth);
  return attachAppRpcServices(runtime, base);
}
