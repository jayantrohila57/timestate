import { createFileRoute, redirect } from "@tanstack/react-router";

import { getPreferredDeviceLocale } from "@timestate/feature-intl";
import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({
      to: urlRegistry.web.localeRoot.path,
      params: { locale: getPreferredDeviceLocale() },
    });
  },
});
