import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/_legacy/audits/")({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: urlRegistry.console.audits.path,
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
