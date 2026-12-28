import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/account/security/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.auth.sessions.path,
      params: { locale: params.locale },
      replace: true,
    });
  },
});
