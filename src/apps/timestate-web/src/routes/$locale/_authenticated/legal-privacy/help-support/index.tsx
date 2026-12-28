import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/legal-privacy/help-support/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.web.supportOverview.path,
      params: { locale: params.locale },
      replace: true,
    });
  },
});
