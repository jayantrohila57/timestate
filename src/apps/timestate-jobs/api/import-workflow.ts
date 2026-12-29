import { getApiHostRuntime } from "@timestate/feature-api-host";
import { createVercelImportWorkflowHandler } from "@timestate/module-upload";

import { createNodeQueueCallback } from "./node-callback.js";

/** Vercel Queue push delivery only. No HTTP server, public rewrite, or local poller. */
export default createNodeQueueCallback(
  createVercelImportWorkflowHandler(() => {
    const runtime = getApiHostRuntime({ rootDir: process.cwd() });
    if (runtime.env.QUEUE_PROVIDER !== "vercel") throw new Error("Vercel import queue is disabled");
    return runtime;
  }),
);
