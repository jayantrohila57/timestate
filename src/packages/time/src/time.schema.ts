import { DateTime } from "luxon";
import { z } from "zod";

import { isValidTimeZone } from "./time.zone.js";

export const ianaTimeZoneSchema = z.string().refine(isValidTimeZone, {
  message: "Invalid IANA time zone",
});

export const isoDateTimeStringSchema = z
  .string()
  .refine((value) => DateTime.fromISO(value, { setZone: true }).isValid, {
    message: "Invalid ISO 8601 date-time",
  });

/** Parse ISO input to a Luxon `DateTime` (zone from string). */
export const parsedIsoDateTimeSchema = isoDateTimeStringSchema.transform((value, ctx) => {
  const dt = DateTime.fromISO(value, { setZone: true });
  if (!dt.isValid) {
    ctx.addIssue({ code: "custom", message: "Invalid ISO 8601 date-time" });
    return z.NEVER;
  }
  return dt;
});
