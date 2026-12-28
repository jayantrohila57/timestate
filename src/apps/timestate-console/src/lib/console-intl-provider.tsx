import type { ReactNode } from "react";

import { IntlProvider } from "use-intl";

import { buildIntlConfigForPreferences, buildUseIntlProviderProps } from "@timestate/feature-intl";

import { consoleApiPreferences } from "@/lib/console-intl";

const intl = buildUseIntlProviderProps(buildIntlConfigForPreferences(consoleApiPreferences));

export function ConsoleIntlProvider({ children }: { children: ReactNode }) {
  return <IntlProvider {...intl}>{children}</IntlProvider>;
}
