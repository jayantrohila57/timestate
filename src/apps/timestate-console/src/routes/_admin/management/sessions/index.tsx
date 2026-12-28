import { createFileRoute, Link } from "@tanstack/react-router";

import { UserInventory, useUserList } from "@timestate/module-user/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/sessions/")({ component: Page });
function Page() {
  const { session } = Route.useRouteContext();
  const query = useUserList(authScope(session.id), {
    query: { limit: 25, offset: 0 },
    params: {},
    body: {},
  });
  return (
    <UserInventory
      query={query}
      link={(u) => (
        <Link to={urlRegistry.console.userDetail.path} params={{ userId: u.id }}>
          {u.name}
        </Link>
      )}
      sessionLink={(u) => (
        <Link to={urlRegistry.console.userSessions.path} params={{ userId: u.id }}>
          {u.activeSessions} sessions
        </Link>
      )}
    />
  );
}
