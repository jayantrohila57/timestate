"use client";
import { defineFieldPlugin, requiredIssue } from "../core.js";
import { TextField, type TextFieldProps } from "./field-text.js";

export type DateFieldProps = Omit<TextFieldProps, "type" | "inputMode" | "maxLength">;

/** ISO calendar dates remain plain date values, never timezone-shifted timestamps. */
export function isIsoCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]),
    month = Number(match[2]),
    day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return month >= 1 && month <= 12 && day >= 1 && day <= (lengths[month - 1] ?? 0);
}
export function DateField(props: DateFieldProps) {
  return <TextField placeholder="YYYY-MM-DD" {...props} inputMode="numeric" maxLength={10} />;
}
export const datePlugin = defineFieldPlugin<string, DateFieldProps>({
  id: "date",
  Component: DateField,
  empty: "",
  validate: (value, { required }) =>
    value === ""
      ? required
        ? requiredIssue
        : undefined
      : isIsoCalendarDate(value)
        ? undefined
        : { key: "field.date.invalid", fallback: "Enter a valid date." },
});
