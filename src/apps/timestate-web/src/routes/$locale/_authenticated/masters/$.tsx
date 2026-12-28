import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/masters/$")({
  beforeLoad: ({ params }) => {
    if (params._splat === "institution-types" || params._splat === "branches") {
      throw redirect({
        to: urlRegistry.web.institutions.path,
        params: { locale: params.locale },
        replace: true,
      });
    }
    throw notFound();
  },
});
