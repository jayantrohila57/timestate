import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/_legacy/stats/")({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: urlRegistry.console.dashboard.path,
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
