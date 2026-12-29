import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { IntlProvider } from "use-intl";

import {
  buildIntlConfigForPreferences,
  buildUseIntlProviderProps,
  defaultLocale,
  getDevicePreferencesSnapshot,
  isSupportedLocale,
  parseDeviceDisplayPreferences,
  type SupportedLocale,
  saveDeviceDisplayPreferences,
  subscribeDeviceDisplayPreferences,
} from "@timestate/feature-intl";
import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale")({
  beforeLoad: ({ params }) => {
    if (!isSupportedLocale(params.locale)) {
      throw redirect({
        to: urlRegistry.web.localeRoot.path,
        params: { locale: defaultLocale },
      });
    }
  },
  component: LocaleLayout,
});

function LocaleLayout() {
  const { locale } = Route.useParams();
  const snapshot = useSyncExternalStore(
    subscribeDeviceDisplayPreferences,
    getDevicePreferencesSnapshot,
    () => "",
  );
  useLayoutEffect(() => {
    saveDeviceDisplayPreferences(locale as SupportedLocale);

    const root = document.documentElement;
    const previousLang = root.lang;
    const previousDir = root.dir;
    root.lang = locale;
    root.dir = locale === "ur-IN" ? "rtl" : "ltr";
    return () => {
      root.lang = previousLang;
      root.dir = previousDir;
    };
  }, [locale]);
  const intl = buildUseIntlProviderProps(
    buildIntlConfigForPreferences(
      parseDeviceDisplayPreferences(locale as SupportedLocale, snapshot),
    ),
  );

  return (
    <IntlProvider
      locale={intl.locale}
      messages={intl.messages}
      timeZone={intl.timeZone}
      formats={intl.formats}
    >
      <Outlet />
    </IntlProvider>
  );
}
