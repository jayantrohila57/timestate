import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: urlRegistry.web.overview.path, params: { locale: params.locale } });
  },
});
