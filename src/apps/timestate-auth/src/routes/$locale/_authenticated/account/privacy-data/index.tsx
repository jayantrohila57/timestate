import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/account/privacy-data/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.auth.consents.path,
      params: { locale: params.locale },
      replace: true,
    });
  },
});
