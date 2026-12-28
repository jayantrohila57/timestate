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
  currency: z.string().length(3).optional(),
  timeZone: z.string().min(1).optional(),
  hour12: z.boolean().optional(),
});

export type DisplayPreferences = z.infer<typeof displayPreferencesSchema>;

export function defaultDisplayPreferences(locale: SupportedLocale): DisplayPreferences {
  return { locale };
}

function applyFormatOverrides(
  base: IntlFormatPresets,
  options: { currency: string; hour12?: boolean | undefined },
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
      [formatPresetNames.currency]: { ...currencyPreset, currency: options.currency },
    };
  }

  if (options.hour12 !== undefined && formats.dateTime) {
    const dateTime = { ...formats.dateTime };
    for (const key of Object.keys(dateTime)) {
      const preset = dateTime[key];
      if (preset && "hour" in preset) {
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
    formats: applyFormatOverrides(baseFormats, { currency, hour12: prefs.hour12 }),
  };
}
