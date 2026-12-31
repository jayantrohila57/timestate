import { metric } from "@vercel/functions";

const names = [
  "timestate.upload.terminal",
  "timestate.upload.elapsed_ms",
  "timestate.upload.bytes",
  "timestate.import.terminal",
  "timestate.import.elapsed_ms",
  "timestate.import.ai_tokens",
] as const;
export type TimestateMetric = (typeof names)[number];
const tagsAllowed = {
  outcome: ["completed", "failed", "blocked", "canceled", "reused"] as const,
  classification: ["classified", "review", "not_attempted"] as const,
  provider: ["ollama", "gateway", "google"] as const,
  purpose: [
    "document.classification",
    "document.ocr",
    "embedding.index",
    "document.summary",
    "document.extraction",
    "assistant.chat",
  ] as const,
};
export function customMetricsEnabled() {
  return process.env["VERCEL"] === "1" && process.env["VERCEL_CUSTOM_METRICS_ENABLED"] === "1";
}
export function createMetricEmitter(enabled: () => boolean, send: typeof metric) {
  return (
    committed: boolean,
    name: TimestateMetric,
    value: number,
    tags: Record<string, string> = {},
  ) => {
    if (
      !(
        committed &&
        enabled() &&
        (names as readonly string[]).includes(name) &&
        Number.isFinite(value)
      ) ||
      value < 0 ||
      value > 1_000_000_000
    )
      return;
    const safe: Record<string, string> = {};
    for (const [key, allowed] of Object.entries(tagsAllowed)) {
      const value = tags[key];
      if (value && (allowed as readonly string[]).includes(value)) safe[key] = value;
    }
    // Telemetry cannot change a committed workflow outcome. Crash after commit may omit an emission;
    // do not replay metrics using a mutating retry or store personal IDs in metric attributes.
    try {
      send(name, value, safe);
    } catch {
      /* Optional telemetry is best effort. */
    }
  };
}
export const emitCommittedMetric = createMetricEmitter(customMetricsEnabled, metric);
