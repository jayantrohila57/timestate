import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/_legacy/sessions/")({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: urlRegistry.console.sessions.path,
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
