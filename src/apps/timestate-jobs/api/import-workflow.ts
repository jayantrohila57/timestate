import type { IncomingMessage, ServerResponse } from "node:http";

import { getApiHostRuntime } from "@timestate/feature-api-host";
import { createVercelImportWorkflowHandler } from "@timestate/module-upload";
import { withVercelRequestTrace } from "@timestate/packages-logger";
import { initializeTelemetry } from "@timestate/packages-logger/instrumentation";

import { createNodeQueueCallback } from "./node-callback.js";

initializeTelemetry("timestate-jobs");

/** Vercel Queue push delivery only. No HTTP server, public rewrite, or local poller. */
const queueCallback = createNodeQueueCallback(
  createVercelImportWorkflowHandler(() => {
    const runtime = getApiHostRuntime({ rootDir: process.cwd(), serviceName: "timestate-jobs" });
    if (runtime.env.QUEUE_PROVIDER !== "vercel") throw new Error("Vercel import queue is disabled");
    return runtime;
  }),
);

export default function handler(request: IncomingMessage, response: ServerResponse) {
  return withVercelRequestTrace(() => queueCallback(request, response));
}
