import type { DateTime as DateTimeType } from "./time.types.js";

import { DateTime } from "luxon";

/** Interpret a JS `Date` as an instant in UTC. */
export function fromJsDateUtc(date: Date): DateTimeType {
  return DateTime.fromJSDate(date, { zone: "utc" });
}

export function toJsDate(dt: DateTimeType): Date {
  return dt.toJSDate();
}
