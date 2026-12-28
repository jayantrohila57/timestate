import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/_legacy/users/$userId/roles/")({
  beforeLoad: ({ params, location }) => {
    throw redirect({
      to: urlRegistry.console.userRoles.path,
      params: { userId: params.userId },
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
