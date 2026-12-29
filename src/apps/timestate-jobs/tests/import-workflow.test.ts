import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  runtime: vi.fn(),
  handler: vi.fn((getContext: () => unknown) => getContext),
}));
vi.mock("@timestate/feature-api-host", () => ({ getApiHostRuntime: mocks.runtime }));
vi.mock("@timestate/module-upload", () => ({ createVercelImportWorkflowHandler: mocks.handler }));
vi.mock("../api/node-callback.js", () => ({
  createNodeQueueCallback: (callback: unknown) => callback,
}));

import handler from "../api/import-workflow.js";

describe("private Vercel jobs entrypoint", () => {
  it("creates the runtime lazily and rejects local queue configuration", () => {
    expect(mocks.runtime).not.toHaveBeenCalled();
    const getContext = handler as unknown as () => unknown;
    expect(getContext).toBeTypeOf("function");
    mocks.runtime.mockReturnValue({ env: { QUEUE_PROVIDER: "pgboss" } });
    expect(getContext).toThrow("Vercel import queue is disabled");
    const cloud = { env: { QUEUE_PROVIDER: "vercel" }, database: {} };
    mocks.runtime.mockReturnValue(cloud);
    expect(getContext?.()).toBe(cloud);
  });
});
