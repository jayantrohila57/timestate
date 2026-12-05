import type { DateTime as DateTimeType } from "./time.types.js";

/** ISO 8601 in UTC (suitable for logs and RPC). */
export function toIsoUtc(dt: DateTimeType): string {
  return dt.toUTC().toISO({ suppressMilliseconds: false }) ?? "";
}

/** ISO 8601 preserving the value's zone offset. */
export function toIso(dt: DateTimeType): string {
  return dt.toISO({ suppressMilliseconds: false }) ?? "";
}
