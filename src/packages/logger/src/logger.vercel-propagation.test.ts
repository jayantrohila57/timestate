import type { SpanContext } from "@opentelemetry/api";

import { AsyncLocalStorage } from "node:async_hooks";

import {
  context,
  propagation,
  ROOT_CONTEXT,
  SpanKind,
  TraceFlags,
  trace,
} from "@opentelemetry/api";
import { InMemorySpanExporter, SimpleSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { registerOTel } from "@vercel/otel";
import { expect, it } from "vitest";

import { privacySpanProcessor } from "./logger.instrumentation.js";
import {
  queueTraceCarrier,
  withQueueTrace,
  withSafeSpan,
  withVercelRequestTrace,
} from "./logger.telemetry.js";

const platform = (digit: string, spanDigit: string): SpanContext => ({
  traceId: digit.repeat(32),
  spanId: spanDigit.repeat(16),
  traceFlags: TraceFlags.SAMPLED,
});

it("uses the actual Vercel SDK runtime propagator, safe sampling boundary and private queue links", async () => {
  const roots = new AsyncLocalStorage<SpanContext | undefined>();
  const symbol = Symbol.for("@vercel/request-context");
  const prior = Object.getOwnPropertyDescriptor(globalThis, symbol);
  // Test-only emulation of the platform-provided runtime context. Production code uses the
  // documented SDK auto propagator, not this internal runtime interface.
  Object.defineProperty(globalThis, symbol, {
    configurable: true,
    value: {
      get: () => ({
        headers: {
          referer: "PRIVATE_REFERER",
          "user-agent": "PRIVATE_AGENT",
          baggage: "PRIVATE_BAGGAGE",
        },
        url: "https://synthetic.invalid/PRIVATE_URL",
        telemetry: { rootSpanContext: roots.getStore(), reportSpans() {} },
        waitUntil() {},
      }),
    },
  });
  const exporter = new InMemorySpanExporter();
  try {
    registerOTel({
      serviceName: "synthetic-test",
      instrumentations: [],
      propagators: ["auto"],
      traceSampler: "parentbased_always_off",
      spanProcessors: [privacySpanProcessor, new SimpleSpanProcessor(exporter)],
      autoDetectResources: false,
    });
    const native = platform("1", "2");
    const other = platform("3", "4");
    const forged = platform("5", "6");
    const ambient = propagation.setBaggage(
      trace.setSpanContext(ROOT_CONTEXT, forged),
      propagation.createBaggage({ private: { value: "PRIVATE_BAGGAGE" } }),
    );
    let carrier: ReturnType<typeof queueTraceCarrier> = {};
    await Promise.all([
      roots.run(native, () =>
        context.with(ambient, () =>
          withVercelRequestTrace(() =>
            withSafeSpan("http.request", {}, async () => {
              expect(propagation.getBaggage(context.active())).toBeUndefined();
              await Promise.resolve();
              await withSafeSpan("queue.publish", {}, async () => {
                carrier = queueTraceCarrier();
              });
            }),
          ),
        ),
      ),
      roots.run(other, () =>
        withVercelRequestTrace(() =>
          withSafeSpan("http.request", {}, async () => {
            await Promise.resolve();
          }),
        ),
      ),
    ]);
    const first = exporter.getFinishedSpans();
    expect(first.filter((s) => s.name === "http.request")).toHaveLength(2);
    expect(
      first.find((s) => s.spanContext().traceId === native.traceId && s.name === "http.request")
        ?.parentSpanContext?.spanId,
    ).toBe(native.spanId);
    expect(
      first.find((s) => s.spanContext().traceId === other.traceId)?.parentSpanContext?.spanId,
    ).toBe(other.spanId);
    expect(first.find((s) => s.name === "queue.publish")?.kind).toBe(SpanKind.PRODUCER);
    expect(carrier.traceparent).toMatch(new RegExp(`^00-${native.traceId}-[0-9a-f]{16}-01$`));
    // No platform-selected trace => no custom root export, even with ambient forged sampled parent.
    await roots.run(undefined, () =>
      context.with(ambient, () =>
        withVercelRequestTrace(() => withSafeSpan("http.request", {}, async () => {})),
      ),
    );
    expect(exporter.getFinishedSpans()).toHaveLength(first.length);
    // Model the platform's 1% selection: one runtime root among 100 requests.
    const beforeSample = exporter.getFinishedSpans().length;
    for (let i = 0; i < 100; i++)
      await roots.run(i === 0 ? native : undefined, () =>
        withVercelRequestTrace(() => withSafeSpan("http.request", {}, async () => {})),
      );
    expect(exporter.getFinishedSpans()).toHaveLength(beforeSample + 1);
    const workerNative = platform("7", "8");
    await roots.run(workerNative, () =>
      withVercelRequestTrace(() =>
        withQueueTrace(carrier, () =>
          withSafeSpan("queue.consume", {}, async () => {
            await withSafeSpan("document.process", {}, async () => {});
          }),
        ),
      ),
    );
    const consumed = exporter.getFinishedSpans().find((s) => s.name === "queue.consume");
    expect(consumed?.kind).toBe(SpanKind.CONSUMER);
    expect(consumed?.spanContext().traceId).toBe(native.traceId);
    expect(consumed?.parentSpanContext?.spanId).toBe(carrier.traceparent?.split("-")[2]);
    expect(consumed?.links).toHaveLength(1);
    expect(consumed?.links[0]?.context).toMatchObject({
      traceId: workerNative.traceId,
      spanId: workerNative.spanId,
    });
    expect(consumed?.links[0]?.attributes ?? {}).toEqual({});
    expect(
      exporter.getFinishedSpans().find((s) => s.name === "document.process")?.parentSpanContext
        ?.spanId,
    ).toBe(consumed?.spanContext().spanId);
    // An unsampled originating producer cannot suppress the platform-selected worker trace.
    const unsampledCarrier = { traceparent: carrier.traceparent?.replace(/01$/u, "00") };
    await roots.run(workerNative, () =>
      withVercelRequestTrace(() =>
        withQueueTrace(unsampledCarrier, () =>
          withSafeSpan("queue.consume", { count: 2 }, async () => {}),
        ),
      ),
    );
    const worker = exporter
      .getFinishedSpans()
      .find((s) => s.name === "queue.consume" && s.attributes["count"] === 2);
    expect(worker?.spanContext().traceId).toBe(workerNative.traceId);
    expect(worker?.parentSpanContext?.spanId).toBe(workerNative.spanId);
    expect(worker?.links[0]?.context.traceId).toBe(native.traceId);
    // When no native context exists, an already sampled private producer still continues.
    await roots.run(undefined, () =>
      withVercelRequestTrace(() =>
        withQueueTrace(carrier, () => withSafeSpan("queue.consume", { count: 3 }, async () => {})),
      ),
    );
    expect(
      exporter
        .getFinishedSpans()
        .find((s) => s.attributes["count"] === 3)
        ?.spanContext().traceId,
    ).toBe(native.traceId);
    // Legacy and invalid messages use native context only and don't invent a link.
    await roots.run(workerNative, () =>
      withVercelRequestTrace(() =>
        withQueueTrace({ traceparent: "invalid-private" }, () =>
          withSafeSpan("queue.consume", { count: 4 }, async () => {}),
        ),
      ),
    );
    const legacy = exporter.getFinishedSpans().find((s) => s.attributes["count"] === 4);
    expect(legacy?.spanContext().traceId).toBe(workerNative.traceId);
    expect(legacy?.links).toHaveLength(0);
    expect(
      JSON.stringify(
        exporter.getFinishedSpans().map((s) => ({
          name: s.name,
          attributes: s.attributes,
          links: s.links,
          events: s.events,
        })),
      ),
    ).not.toContain("PRIVATE");
  } finally {
    propagation.disable();
    trace.disable();
    context.disable();
    if (prior) Object.defineProperty(globalThis, symbol, prior);
    else Reflect.deleteProperty(globalThis, symbol);
  }
});
