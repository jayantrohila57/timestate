import type { DateTime as DateTimeType } from "./time.types.js";

import { DateTime } from "luxon";

/** Parse ISO 8601; preserves offset or `Z` when present. */
export function parseIso(value: string): DateTimeType {
  const dt = DateTime.fromISO(value, { setZone: true });
  if (!dt.isValid) {
    throw new Error(`Invalid ISO date-time: ${value}`);
  }
  return dt;
}

export function tryParseIso(value: string): DateTimeType | undefined {
  const dt = DateTime.fromISO(value, { setZone: true });
  return dt.isValid ? dt : undefined;
}
