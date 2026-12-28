import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/_legacy/roles/$roleId/")({
  beforeLoad: ({ params, location }) => {
    throw redirect({
      to: urlRegistry.console.roleDetail.path,
      params: { roleId: params.roleId },
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
