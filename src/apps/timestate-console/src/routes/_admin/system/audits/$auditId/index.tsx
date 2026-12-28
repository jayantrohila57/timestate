import { createFileRoute } from "@tanstack/react-router";

import { AuditDetails, useAuditGet } from "@timestate/module-audit/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/system/audits/$auditId/")({ component: Page });
function Page() {
  const { session } = Route.useRouteContext();
  const { auditId } = Route.useParams();
  const query = useAuditGet(authScope(session.id), {
    query: {},
    params: { id: auditId },
    body: {},
  });
  return <AuditDetails query={query} />;
}
