import { createFileRoute, redirect } from "@tanstack/react-router";

import { defaultLocale } from "@timestate/feature-intl";
import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({
      to: urlRegistry.auth.localeRoot.path,
      params: { locale: defaultLocale },
    });
  },
});
