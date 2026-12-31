import { afterEach, describe, expect, it, vi } from "vitest";

import { createImportInvalidation } from "./import-workflow.invalidation.js";

afterEach(() => vi.useRealTimers());

describe("workflow SSE invalidation", () => {
  it("coalesces 100 hidden events to one non-inbox invalidation", () => {
    vi.useFakeTimers();
    const flush = vi.fn();
    const invalidation = createImportInvalidation(flush);
    for (let i = 0; i < 100; i++) invalidation.schedule(false);
    vi.advanceTimersByTime(1250);
    expect(flush.mock.calls).toEqual([[false]]);
  });
  it("retains an inbox-visible completion in a hidden event burst without postponing delivery", () => {
    vi.useFakeTimers();
    const flush = vi.fn();
    const invalidation = createImportInvalidation(flush);
    invalidation.schedule(false);
    vi.advanceTimersByTime(1000);
    invalidation.schedule(true);
    invalidation.schedule(false);
    vi.advanceTimersByTime(250);
    expect(flush.mock.calls).toEqual([[true]]);
    invalidation.schedule(false);
    vi.advanceTimersByTime(1250);
    expect(flush.mock.calls).toEqual([[true], [false]]);
  });
  it("clears pending events on disconnect", () => {
    vi.useFakeTimers();
    const flush = vi.fn();
    const invalidation = createImportInvalidation(flush);
    invalidation.schedule(true);
    invalidation.clear();
    vi.advanceTimersByTime(1250);
    expect(flush).not.toHaveBeenCalled();
  });
});
