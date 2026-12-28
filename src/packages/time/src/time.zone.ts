import type { DateTime as DateTimeType } from "./time.types.js";

import { IANAZone } from "luxon";

export const UTC = "utc" as const;

export function isValidTimeZone(zone: string): boolean {
  return IANAZone.isValidZone(zone);
}

export function inZone(dt: DateTimeType, zone: string): DateTimeType {
  if (!isValidTimeZone(zone)) {
    throw new Error(`Invalid IANA time zone: ${zone}`);
  }
  return dt.setZone(zone);
}
