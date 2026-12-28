import { createFileRoute } from "@tanstack/react-router";

import { OperatorHealth, useApiHealth } from "@timestate/module-health/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/system/health/")({ component: Page });
function Page() {
  const { session } = Route.useRouteContext();
  const health = useApiHealth(authScope(session.id));
  return <OperatorHealth health={health} />;
}
