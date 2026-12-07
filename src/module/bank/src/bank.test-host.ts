import type { PermissionPolicy } from "@timestate/feature-permissions";
import type { Database } from "@timestate/packages-db";
import { createFastifyServer } from "@timestate/packages-fastify";
import { createLogger, type Logger } from "@timestate/packages-logger";
import {
  type RpcUser,
  registerRestOnFastify,
  registerRpcOnFastify,
  rpcBase,
  type TimestateRpcContext,
} from "@timestate/packages-rpc";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { bankActionRegistry, bankPermissionPolicy } from "./bank.policy.js";
import { createBankRouter } from "./bank.router.js";

export const FIXTURE_USER_ID_HEADER = "x-fixture-user-id";
export const FIXTURE_USER_ROLES_HEADER = "x-fixture-user-roles";

function normalizeHeaders(raw: FastifyRequest["headers"]): Readonly<Record<string, string>> {
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) {
      continue;
    }
    headers[key.toLowerCase()] = Array.isArray(value) ? value.join(", ") : value;
  }
  return headers;
}

function resolveFixtureUser(headers: Readonly<Record<string, string>>): RpcUser | null {
  const id = headers[FIXTURE_USER_ID_HEADER];
  if (id === undefined) {
    return null;
  }
  const rolesHeader = headers[FIXTURE_USER_ROLES_HEADER] ?? "";
  const roles = rolesHeader
    .split(",")
    .map((role) => role.trim())
    .filter((role) => role.length > 0);
  return { id, roles };
}

export type BankTestHostOptions = {
  database: Database;
  policy?: PermissionPolicy;
  logger?: Logger;
};

export function createBankTestServer(options: BankTestHostOptions): FastifyInstance {
  const logger = options.logger ?? createLogger({ name: "bank-test-host", level: "warn" });
  const policy = options.policy ?? bankPermissionPolicy;
  const server = createFastifyServer({ logger });
  const router = rpcBase.router({ bank: createBankRouter({ policy }) });

  const shared: Omit<TimestateRpcContext, "user" | "headers" | "requestId"> = {
    env: {},
    logger,
    database: options.database,
    s3: {} as never,
    objectStorage: { bucket: "test", ensureBucket: async () => {} },
    ollama: {} as never,
    display: { locale: "en" },
    localizeError: (_code, fallback) => fallback,
    actionRegistry: bankActionRegistry,
    permissionPolicy: policy,
    auditRecorder: { record: async () => false },
    eventBus: { publish: () => undefined },
  };

  const createContext = async (request: FastifyRequest): Promise<TimestateRpcContext> => {
    const headers = normalizeHeaders(request.headers);
    return {
      ...shared,
      user: resolveFixtureUser(headers),
      requestId: "",
      headers,
      clientIp: request.ip,
    };
  };

  const mountOptions = {
    router,
    createContext,
    onError: (error: unknown) => {
      logger.error({ err: error }, "bank test rpc/rest error");
    },
  };

  registerRpcOnFastify(server, mountOptions);
  registerRestOnFastify(server, mountOptions);

  return server;
}
