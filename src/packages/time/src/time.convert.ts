import { DateTime } from "luxon";
import type { DateTime as DateTimeType } from "./time.types.js";

/** Interpret a JS `Date` as an instant in UTC. */
export function fromJsDateUtc(date: Date): DateTimeType {
  return DateTime.fromJSDate(date, { zone: "utc" });
}

export function toJsDate(dt: DateTimeType): Date {
  return dt.toJSDate();
}
