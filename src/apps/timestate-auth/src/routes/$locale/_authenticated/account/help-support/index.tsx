import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/account/help-support/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.auth.supportOverview.path,
      params: { locale: params.locale },
      replace: true,
    });
  },
});
