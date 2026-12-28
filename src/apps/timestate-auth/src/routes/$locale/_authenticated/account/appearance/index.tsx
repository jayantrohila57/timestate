import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/account/appearance/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.auth.theme.path,
      params: { locale: params.locale },
      replace: true,
    });
  },
});
