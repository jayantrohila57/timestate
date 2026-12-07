/** BCP 47 locale tags shipped in `messages/*.json`. */
export const supportedLocales = ["en-IN", "en-US", "ur-IN", "hi-IN"] as const;

export type SupportedLocale = (typeof supportedLocales)[number];

export const defaultLocale = "en-IN" satisfies SupportedLocale;

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (supportedLocales as readonly string[]).includes(value);
}
