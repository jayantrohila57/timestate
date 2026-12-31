import { afterEach, describe, expect, it, vi } from "vitest";

import { createMetricEmitter, customMetricsEnabled } from "./logger.metrics.js";

afterEach(() => vi.unstubAllEnvs());
describe("bounded opt-in committed metrics", () => {
  it("is disabled locally and on Vercel until the explicit operator switch", () => {
    vi.stubEnv("VERCEL", "0");
    vi.stubEnv("VERCEL_CUSTOM_METRICS_ENABLED", "1");
    expect(customMetricsEnabled()).toBe(false);
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_CUSTOM_METRICS_ENABLED", "0");
    expect(customMetricsEnabled()).toBe(false);
    vi.stubEnv("VERCEL_CUSTOM_METRICS_ENABLED", "1");
    expect(customMetricsEnabled()).toBe(true);
  });
  it("never emits replay, disabled, invalid numeric or sensitive/high-cardinality data", () => {
    const send = vi.fn();
    const disabled = createMetricEmitter(() => false, send);
    disabled(true, "timestate.import.terminal", 1);
    const emit = createMetricEmitter(() => true, send);
    emit(false, "timestate.import.terminal", 1);
    emit(true, "timestate.import.ai_tokens", NaN);
    emit(true, "timestate.upload.elapsed_ms", -1);
    expect(send).not.toHaveBeenCalled();
    emit(true, "timestate.import.ai_tokens", 42, {
      provider: "gateway",
      purpose: "document.ocr",
      ownerId: "PRIVATE",
      outcome: "PRIVATE",
      model: "PRIVATE",
      classification: "classified",
    });
    expect(send.mock.calls).toEqual([
      [
        "timestate.import.ai_tokens",
        42,
        { provider: "gateway", purpose: "document.ocr", classification: "classified" },
      ],
    ]);
  });
  it("does not break the committed operation if the metric sink throws", () => {
    const emit = createMetricEmitter(
      () => true,
      () => {
        throw new Error("unavailable");
      },
    );
    expect(() =>
      emit(true, "timestate.upload.terminal", 1, { outcome: "completed" }),
    ).not.toThrow();
  });
});
