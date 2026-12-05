/** Subset of [next-intl `Formats`](https://next-intl.dev/docs/usage/configuration#formats) for regional date/number/currency. */
export type IntlFormatPresets = {
  dateTime?: Record<string, Intl.DateTimeFormatOptions>;
  number?: Record<string, Intl.NumberFormatOptions>;
};

/** Shared preset names — use with `useFormatter().dateTime('short')` etc. in the Next app. */
export const formatPresetNames = {
  dateShort: "dateShort",
  dateMedium: "dateMedium",
  dateTime: "dateTime",
  time: "time",
  currency: "currency",
  decimal: "decimal",
  percent: "percent",
} as const;

/** India-region presets (en-IN, hi-IN, ur-IN). */
export const indiaFormatPresets: IntlFormatPresets = {
  dateTime: {
    dateShort: { day: "numeric", month: "short", year: "numeric" },
    dateMedium: { day: "numeric", month: "long", year: "numeric" },
    dateTime: {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    },
    time: { hour: "numeric", minute: "2-digit", hour12: true },
  },
  number: {
    decimal: { maximumFractionDigits: 2 },
    currency: { style: "currency", currency: "INR" },
    percent: { style: "percent", maximumFractionDigits: 1 },
  },
};

/** US-region presets (en-US). */
export const usFormatPresets: IntlFormatPresets = {
  dateTime: {
    dateShort: { month: "numeric", day: "numeric", year: "numeric" },
    dateMedium: { month: "long", day: "numeric", year: "numeric" },
    dateTime: {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    },
    time: { hour: "numeric", minute: "2-digit", hour12: true },
  },
  number: {
    decimal: { maximumFractionDigits: 2 },
    currency: { style: "currency", currency: "USD" },
    percent: { style: "percent", maximumFractionDigits: 1 },
  },
};

export function formatPresetsForLocale(locale: string): IntlFormatPresets {
  if (locale === "en-US") {
    return usFormatPresets;
  }
  return indiaFormatPresets;
}
