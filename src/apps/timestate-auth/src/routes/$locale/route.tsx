import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { IntlProvider } from "use-intl";

import {
  buildIntlConfigForPreferences,
  buildUseIntlProviderProps,
  defaultLocale,
  isSupportedLocale,
  type SupportedLocale,
} from "@timestate/feature-intl";
import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale")({
  beforeLoad: ({ params }) => {
    if (!isSupportedLocale(params.locale)) {
      throw redirect({
        to: urlRegistry.auth.localeRoot.path,
        params: { locale: defaultLocale },
      });
    }
  },
  component: LocaleLayout,
});

function LocaleLayout() {
  const { locale } = Route.useParams();
  useLayoutEffect(() => {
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
    buildIntlConfigForPreferences({ locale: locale as SupportedLocale }),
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
