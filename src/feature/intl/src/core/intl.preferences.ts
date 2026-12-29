import type { SupportedLocale } from "./intl.locales.js";

import { z } from "zod";

import { supportedLocaleSchema } from "../schema/intl.schema.js";
import {
  formatPresetNames,
  formatPresetsForLocale,
  type IntlFormatPresets,
} from "./intl.formats.js";
import { getMessages } from "./intl.messages.js";
import { getRegionalLocaleProfile, type IntlConfig } from "./intl.profile.js";

/**
 * UI display preferences. Financial amounts keep their own ISO currency on domain
 * records — changing `locale` must not imply a transaction currency change.
 */
export const displayPreferencesSchema = z.object({
  locale: supportedLocaleSchema,
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/u)
    .optional(),
  timeZone: z
    .string()
    .min(1)
    .max(100)
    .refine((zone) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }, "Invalid time zone")
    .optional(),
  hour12: z.boolean().optional(),
  dateStyle: z.enum(["short", "medium", "long"]).optional(),
  useGrouping: z.boolean().optional(),
  currencyDisplay: z.enum(["symbol", "code", "name"]).optional(),
});

export type DisplayPreferences = z.infer<typeof displayPreferencesSchema>;

export function defaultDisplayPreferences(locale: SupportedLocale): DisplayPreferences {
  return { locale };
}

function applyFormatOverrides(
  base: IntlFormatPresets,
  options: Omit<DisplayPreferences, "locale"> & { currency: string },
): IntlFormatPresets {
  const formats: IntlFormatPresets = {};
  if (base.dateTime) {
    formats.dateTime = { ...base.dateTime };
  }
  if (base.number) {
    formats.number = { ...base.number };
  }

  const currencyPreset = formats.number?.[formatPresetNames.currency];
  if (currencyPreset) {
    formats.number = {
      ...formats.number,
      [formatPresetNames.currency]: {
        ...currencyPreset,
        currency: options.currency,
        ...(options.currencyDisplay ? { currencyDisplay: options.currencyDisplay } : {}),
      },
    };
  }

  if (options.useGrouping !== undefined && formats.number) {
    formats.number = Object.fromEntries(
      Object.entries(formats.number).map(([name, preset]) => [
        name,
        { ...preset, useGrouping: options.useGrouping },
      ]),
    );
  }

  if (options.dateStyle && formats.dateTime) {
    formats.dateTime = {
      ...formats.dateTime,
      [formatPresetNames.dateShort]: { dateStyle: options.dateStyle },
      [formatPresetNames.dateMedium]: { dateStyle: options.dateStyle },
      [formatPresetNames.dateTime]: { dateStyle: options.dateStyle, timeStyle: "short" },
    };
  }

  if (options.hour12 !== undefined && formats.dateTime) {
    const dateTime = { ...formats.dateTime };
    for (const key of Object.keys(dateTime)) {
      const preset = dateTime[key];
      if (preset && ("hour" in preset || "timeStyle" in preset)) {
        dateTime[key] = { ...preset, hour12: options.hour12 };
      }
    }
    formats.dateTime = dateTime;
  }

  return formats;
}

export function buildIntlConfigForPreferences(input: DisplayPreferences): IntlConfig {
  const prefs = displayPreferencesSchema.parse(input);
  const profile = getRegionalLocaleProfile(prefs.locale);
  const currency = prefs.currency ?? profile.currency;
  const timeZone = prefs.timeZone ?? profile.timeZone;
  const baseFormats = formatPresetsForLocale(profile.locale);

  return {
    locale: profile.locale,
    messages: getMessages(profile.locale),
    timeZone,
    formats: applyFormatOverrides(baseFormats, { ...prefs, currency }),
  };
}
