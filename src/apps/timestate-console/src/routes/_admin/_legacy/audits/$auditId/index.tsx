import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/_admin/_legacy/audits/$auditId/")({
  beforeLoad: ({ params, location }) => {
    throw redirect({
      to: urlRegistry.console.auditDetail.path,
      params: { auditId: params.auditId },
      search: location.search,
      hash: location.hash,
      replace: true,
    });
  },
});
