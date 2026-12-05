import type { DateTime as DateTimeType } from "./time.types.js";

export function isBefore(a: DateTimeType, b: DateTimeType): boolean {
  return a.toMillis() < b.toMillis();
}

export function isAfter(a: DateTimeType, b: DateTimeType): boolean {
  return a.toMillis() > b.toMillis();
}

export function minDateTime(...values: readonly DateTimeType[]): DateTimeType {
  if (values.length === 0) {
    throw new Error("minDateTime requires at least one value");
  }
  return values.reduce((earliest, current) =>
    current.toMillis() < earliest.toMillis() ? current : earliest,
  );
}

export function maxDateTime(...values: readonly DateTimeType[]): DateTimeType {
  if (values.length === 0) {
    throw new Error("maxDateTime requires at least one value");
  }
  return values.reduce((latest, current) =>
    current.toMillis() > latest.toMillis() ? current : latest,
  );
}
