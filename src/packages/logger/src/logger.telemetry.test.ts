import { context, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import {
  BasicTracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createLogger } from "./logger.client.js";
import { privacySpanProcessor } from "./logger.instrumentation.js";
import {
  currentOperationContext,
  queueTraceCarrier,
  setSafeSpanFields,
  withOperationContext,
  withQueueTrace,
  withSafeSpan,
} from "./logger.telemetry.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  trace.disable();
  context.disable();
});

describe("safe operational telemetry", () => {
  it("emits native Vercel severities and excludes raw identifiers, passwords, query, and error payloads", () => {
    vi.stubEnv("VERCEL", "1");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const logger = createLogger({ name: "timestate-api", level: "info" });
    withOperationContext({}, () => {
      const fields = {
        procedure: "library.importGet",
        durationMs: 7,
        body: { document: "PRIVATE" },
        fileId: "PRIVATE_ID",
        url: "/PRIVATE",
        err: new Error("PRIVATE_ERROR"),
        password: "PRIVATE_PASSWORD",
      };
      logger.info(fields, "rpc.response");
      logger.warn(fields, "rpc.failed");
      logger.error(fields, "rpc.error");
      for (const spy of [info, warn, error]) {
        const output = String(spy.mock.calls[0]?.[0]);
        expect(output).not.toContain("PRIVATE");
        expect(JSON.parse(output)).toMatchObject({
          app: "timestate-api",
          durationMs: 7,
          procedure: "library.importGet",
          requestId: currentOperationContext()?.requestId,
        });
      }
      expect(JSON.parse(String(error.mock.calls[0]?.[0])).level).toBe("error");
    });
  });
  it("exports parent/child spans safely, strips unsafe auto instrumentation, and validates queue context", async () => {
    const exporter = new InMemorySpanExporter();
    const manager = new AsyncLocalStorageContextManager().enable();
    context.setGlobalContextManager(manager);
    const provider = new BasicTracerProvider({
      spanProcessors: [privacySpanProcessor, new SimpleSpanProcessor(exporter)],
    });
    trace.setGlobalTracerProvider(provider);
    let carrier: ReturnType<typeof queueTraceCarrier> = {};
    await withOperationContext({}, () =>
      withSafeSpan("queue.publish", { count: 1, password: "PRIVATE" }, async (span) => {
        carrier = queueTraceCarrier();
        span.setAttribute("db.statement", "PRIVATE SQL");
        span.addEvent("PRIVATE_EVENT", { prompt: "PRIVATE_PROMPT" });
        await withSafeSpan(
          "storage.put",
          { operation: "put", objectKey: "PRIVATE_KEY" },
          async (child) => {
            setSafeSpanFields(child, { outcome: "success" });
          },
        );
      }),
    );
    expect(carrier.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-0[01]$/u);
    await withQueueTrace(carrier, () =>
      withSafeSpan("queue.consume", { attempt: 1 }, async () => {}),
    );
    trace
      .getTracer("synthetic.auto")
      .startSpan("SELECT PRIVATE SQL", { attributes: { "drizzle.query.params": "PRIVATE_PARAMS" } })
      .end();
    const spans = exporter.getFinishedSpans();
    expect(spans.map((s) => s.name)).toContain("platform.operation");
    expect(spans.find((s) => s.name === "storage.put")?.spanContext().traceId).toBe(
      spans.find((s) => s.name === "queue.publish")?.spanContext().traceId,
    );
    expect(spans.find((s) => s.name === "queue.consume")?.spanContext().traceId).toBe(
      spans.find((s) => s.name === "queue.publish")?.spanContext().traceId,
    );
    expect(
      JSON.stringify(
        spans.map((s) => ({
          name: s.name,
          attributes: s.attributes,
          events: s.events,
          status: s.status,
        })),
      ),
    ).not.toContain("PRIVATE");
    await provider.shutdown();
    manager.disable();
  });
});
