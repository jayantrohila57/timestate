import { describe, expect, it } from "vitest";

import { createApiHostRuntime, createRpcContext, getApiHostRuntime } from "../index.js";

describe("@timestate/feature-api-host", () => {
  it("exports runtime and context factories", () => {
    expect(typeof createApiHostRuntime).toBe("function");
    expect(typeof getApiHostRuntime).toBe("function");
    expect(typeof createRpcContext).toBe("function");
  });
});
