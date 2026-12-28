import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { IntlProvider } from "use-intl";

import {
  buildIntlConfigForPreferences,
  buildUseIntlProviderProps,
  defaultLocale,
  isSupportedLocale,
  type SupportedLocale,
} from "@timestate/feature-intl";

export const Route = createFileRoute("/$locale")({
  beforeLoad: ({ params }) => {
    if (!isSupportedLocale(params.locale)) {
      throw redirect({
        to: "/$locale",
        params: { locale: defaultLocale },
      });
    }
  },
  component: LocaleLayout,
});

function LocaleLayout() {
  const { locale } = Route.useParams();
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
