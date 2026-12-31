import type { Attributes, Span, SpanContext } from "@opentelemetry/api";

import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

import {
  context,
  createContextKey,
  isSpanContextValid,
  propagation,
  ROOT_CONTEXT,
  SpanKind,
  SpanStatusCode,
  TraceFlags,
  trace,
} from "@opentelemetry/api";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
export const traceparentPattern = /^00-(?!0{32}-)[0-9a-f]{32}-(?!0{16}-)[0-9a-f]{16}-0[01]$/u;
const safeSymbol = /^[A-Za-z0-9_.:/-]{1,100}$/u;
const numericFields = new Set([
  "durationMs",
  "statusCode",
  "count",
  "total",
  "attempt",
  "retryAfterSeconds",
  "bytes",
  "inputTokens",
  "outputTokens",
  "embeddingTokens",
  "port",
]);
const symbolFields = new Set([
  "app",
  "module",
  "procedure",
  "operation",
  "actionId",
  "outcome",
  "status",
  "code",
  "errorCode",
  "method",
  "provider",
  "model",
  "queue",
  "stage",
  "name",
]);
export function safeTelemetryFields(fields: Record<string, unknown>): Attributes {
  const result: Attributes = {};
  for (const [key, value] of Object.entries(fields)) {
    if (numericFields.has(key) && typeof value === "number" && Number.isFinite(value) && value >= 0)
      result[key] = value;
    else if (symbolFields.has(key) && typeof value === "string" && safeSymbol.test(value))
      result[key] = value;
    else if (
      ["requestId", "correlationId"].includes(key) &&
      typeof value === "string" &&
      uuid.test(value)
    )
      result[key] = value;
    else if (key === "traceId" && typeof value === "string" && /^[0-9a-f]{32}$/u.test(value))
      result[key] = value;
    else if (key === "spanId" && typeof value === "string" && /^[0-9a-f]{16}$/u.test(value))
      result[key] = value;
  }
  return result;
}

type OperationContext = { requestId: string; correlationId: string };
const operations = new AsyncLocalStorage<OperationContext>();
export const currentOperationContext = () => operations.getStore();
export function withOperationContext<T>(input: Partial<OperationContext> = {}, run: () => T): T {
  const existing = currentOperationContext();
  const requestId =
    input.requestId && uuid.test(input.requestId)
      ? input.requestId
      : (existing?.requestId ?? randomUUID());
  const correlationId =
    input.correlationId && uuid.test(input.correlationId)
      ? input.correlationId
      : (existing?.correlationId ?? requestId);
  return operations.run({ requestId, correlationId }, run);
}
export function logCorrelation(): Attributes {
  const correlation = currentOperationContext();
  const span = trace.getActiveSpan()?.spanContext();
  return {
    ...(correlation ?? {}),
    ...(span && isSpanContextValid(span) ? { traceId: span.traceId, spanId: span.spanId } : {}),
  };
}

/** The SDK's auto propagator reads the platform-owned request context. Never pass inbound
 * HTTP headers: they may contain forged traceparent, tracestate, or personal baggage. */
export function withVercelRequestTrace<T>(run: () => T): T {
  let native = ROOT_CONTEXT;
  try {
    native = propagation.deleteBaggage(propagation.extract(ROOT_CONTEXT, Object.create(null)));
  } catch {
    // A telemetry-only SDK failure must not fail the application request.
  }
  return context.with(native, run);
}

const queueLinkKey = createContextKey("timestate.queue.link");
function validSpanContext(value: SpanContext | undefined): value is SpanContext {
  return Boolean(value && isSpanContextValid(value));
}
function sampled(value: SpanContext | undefined): boolean {
  return validSpanContext(value) && Boolean(value.traceFlags & TraceFlags.SAMPLED);
}
function linkContext(value: SpanContext): SpanContext {
  // Do not forward vendor tracestate or arbitrary carrier attributes on secondary links.
  return {
    traceId: value.traceId,
    spanId: value.spanId,
    traceFlags: value.traceFlags,
    isRemote: true,
  };
}
function sameSpan(left: SpanContext, right: SpanContext) {
  return left.traceId === right.traceId && left.spanId === right.spanId;
}

export const safeSpanNames = [
  "http.request",
  "rpc.procedure",
  "auth.session.resolve",
  "auth.callback",
  "db.owner_transaction",
  "queue.publish",
  "queue.consume",
  "upload.verify_metadata",
  "document.process",
  "document.extract",
  "document.ocr",
  "document.embed",
  "document.classify",
  "document.index",
  "document.search",
  "document.organize",
  "ai.provider.call",
  "storage.ping",
  "storage.ensure",
  "storage.put",
  "storage.get",
  "storage.delete",
  "storage.exists",
  "storage.list",
  "notification.record",
  "notification.stream",
] as const;
export type SafeSpanName = (typeof safeSpanNames)[number];
export function setSafeSpanFields(span: Span, fields: Record<string, unknown>) {
  span.setAttributes(safeTelemetryFields(fields));
  if (fields["outcome"] === "error") span.setStatus({ code: SpanStatusCode.ERROR });
}
export async function withSafeSpan<T>(
  name: SafeSpanName,
  fields: Record<string, unknown>,
  run: (span: Span) => Promise<T>,
): Promise<T> {
  const link = name === "queue.consume" ? context.active().getValue(queueLinkKey) : undefined;
  const kind =
    name === "http.request"
      ? SpanKind.SERVER
      : name === "queue.publish"
        ? SpanKind.PRODUCER
        : name === "queue.consume"
          ? SpanKind.CONSUMER
          : SpanKind.INTERNAL;
  return trace.getTracer("timestate.operations").startActiveSpan(
    name,
    {
      attributes: safeTelemetryFields(fields),
      kind,
      ...(link ? { links: [{ context: link as SpanContext }] } : {}),
    },
    async (span) => {
      try {
        return await run(span);
      } catch (error) {
        // Never recordException or an exception message: provider/parser errors can contain personal data.
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw error;
      } finally {
        span.end();
      }
    },
  );
}
export function queueTraceCarrier(): { traceparent?: string; correlationId?: string } {
  const active = trace.getActiveSpan()?.spanContext();
  const traceparent =
    active && isSpanContextValid(active)
      ? `00-${active.traceId}-${active.spanId}-0${active.traceFlags & 1}`
      : undefined;
  const correlationId = currentOperationContext()?.correlationId;
  return {
    ...(traceparent && traceparentPattern.test(traceparent) ? { traceparent } : {}),
    ...(correlationId ? { correlationId } : {}),
  };
}
/** Only call for a validated private queue message, never for caller-provided HTTP headers. */
export function withQueueTrace<T>(
  carrier: { traceparent?: string | undefined; correlationId?: string | undefined },
  run: () => T,
): T {
  let parent = context.active().deleteValue(queueLinkKey);
  const native = trace.getSpanContext(parent);
  let producer: SpanContext | undefined;
  if (carrier.traceparent && traceparentPattern.test(carrier.traceparent)) {
    const [, traceId, spanId, flags] = carrier.traceparent.split("-");
    if (traceId && spanId && flags)
      producer = { traceId, spanId, traceFlags: Number(flags), isRemote: true };
  }
  // One span has one parent. Preserve sampled producer causality across deliveries, with
  // an attribute-free link to the independently sampled native invocation. An unsampled
  // producer must not suppress a sampled native worker request (link producer instead).
  if (validSpanContext(producer) && (sampled(producer) || !sampled(native))) {
    parent = trace.setSpanContext(parent, producer);
    if (validSpanContext(native) && !sameSpan(producer, native))
      parent = parent.setValue(queueLinkKey, linkContext(native));
  } else if (
    validSpanContext(producer) &&
    validSpanContext(native) &&
    !sameSpan(producer, native)
  ) {
    parent = parent.setValue(queueLinkKey, linkContext(producer));
  }
  return context.with(parent, () =>
    withOperationContext(
      { ...(carrier.correlationId ? { correlationId: carrier.correlationId } : {}) },
      run,
    ),
  );
}
