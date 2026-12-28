import { createFileRoute, Link } from "@tanstack/react-router";

import { AuditInventory, useAuditList } from "@timestate/module-audit/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/system/audits/")({ component: Page });
function Page() {
  const { session } = Route.useRouteContext();
  const query = useAuditList(authScope(session.id), {
    query: { limit: 25, offset: 0 },
    params: {},
    body: {},
  });
  return (
    <AuditInventory
      query={query}
      link={(r) => (
        <Link to={urlRegistry.console.auditDetail.path} params={{ auditId: r.id }}>
          {r.actionId}
        </Link>
      )}
    />
  );
}
