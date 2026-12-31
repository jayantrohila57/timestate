import type { ReadableSpan, SpanProcessor } from "@opentelemetry/sdk-trace-base";

import { registerOTel } from "@vercel/otel";

import { createLogger } from "./logger.client.js";
import { safeSpanNames, safeTelemetryFields } from "./logger.telemetry.js";

/** Run before the exporter: discard raw ORM/HTTP/provider fields, events and exception messages. */
export function sanitizeSpan(span: ReadableSpan) {
  const attributes = safeTelemetryFields(span.attributes);
  for (const key of Object.keys(span.attributes)) delete span.attributes[key];
  Object.assign(span.attributes, attributes);
  const mutable = span as unknown as {
    name: string;
    status: { message?: string };
    events: unknown[];
    links: { attributes?: Record<string, unknown> }[];
  };
  if (!(safeSpanNames as readonly string[]).includes(span.name))
    mutable.name = "platform.operation";
  delete mutable.status.message;
  mutable.events.length = 0;
  for (const link of mutable.links)
    if (link.attributes)
      for (const key of Object.keys(link.attributes)) delete link.attributes[key];
}
export const privacySpanProcessor: SpanProcessor = {
  onStart() {},
  onEnd: sanitizeSpan,
  forceFlush: async () => {},
  shutdown: async () => {},
};
let registered = false;
export function initializeTelemetry(serviceName: "timestate-api" | "timestate-jobs") {
  if (registered || process.env["VERCEL"] !== "1" || process.env["OTEL_SDK_DISABLED"] === "true")
    return;
  try {
    registerOTel({
      serviceName,
      // Auto includes the Vercel runtime propagator. The boundary extracts an empty
      // carrier, never untrusted HTTP headers, and removes baggage. No outbound auto instrumentation.
      instrumentations: [],
      propagators: ["auto"],
      // No independently sampled custom roots. Follow the native runtime decision or a
      // validated previously sampled private queue message.
      traceSampler: "parentbased_always_off",
      spanProcessors: [privacySpanProcessor, "auto"],
      logRecordProcessors: [],
      metricReaders: [],
    });
    registered = true;
  } catch {
    createLogger({ name: serviceName, level: "warn" }).warn("telemetry.registration_failed");
  }
}
