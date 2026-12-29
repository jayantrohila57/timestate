import type { TimestateApiRuntime } from "./runtime.types.js";

import {
  type CreateApiHostRuntimeOptions,
  createApiHostRuntime,
} from "@timestate/feature/api-host";
import { createVercelImportWorkflowDispatcher } from "@timestate/module/upload";

import { attachAppEventsServices } from "./runtime.events.js";
import { attachAppPolicyServices } from "./runtime.policy.js";

type TimestateApiGlobal = typeof globalThis & {
  __timestateApiRuntime?: TimestateApiRuntime;
};

/** Singleton runtime including action catalog, permission policy, and Drizzle audit recorder. */
export function getTimestateApiRuntime(options: CreateApiHostRuntimeOptions): TimestateApiRuntime {
  const g = globalThis as TimestateApiGlobal;
  g.__timestateApiRuntime ??= attachAppEventsServices(
    attachAppPolicyServices(createApiHostRuntime(options)),
  );
  if (g.__timestateApiRuntime.env.QUEUE_PROVIDER === "vercel") {
    g.__timestateApiRuntime.importWorkflowDispatcher ??= createVercelImportWorkflowDispatcher();
  }
  return g.__timestateApiRuntime;
}
