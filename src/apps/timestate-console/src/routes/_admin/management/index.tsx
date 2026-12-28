import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/management/")({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: urlRegistry.console.users.path,
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
