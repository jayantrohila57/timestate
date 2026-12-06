import type { Formats } from "use-intl/core";
import type { IntlConfig } from "./intl.profile.js";
import type { MessageCatalog } from "./intl.types.js";

/** Props for `IntlProvider` from [use-intl](https://github.com/amannn/use-intl). */
export type UseIntlProviderProps = {
  locale: string;
  messages: MessageCatalog;
  timeZone: string;
  formats: Formats;
};

export function buildUseIntlProviderProps(config: IntlConfig): UseIntlProviderProps {
  return {
    locale: config.locale,
    messages: config.messages,
    timeZone: config.timeZone,
    // Presets are built from `Intl.*` option types; use-intl narrows them for formatting APIs.
    formats: config.formats as Formats,
  };
}
