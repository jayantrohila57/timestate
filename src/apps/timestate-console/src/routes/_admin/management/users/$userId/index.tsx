import { createFileRoute, Link } from "@tanstack/react-router";

import { UserDetails, useUserGet } from "@timestate/module-user/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/users/$userId/")({ component: Page });
function Page() {
  const { session } = Route.useRouteContext();
  const { userId } = Route.useParams();
  const query = useUserGet(authScope(session.id), { params: { id: userId }, query: {}, body: {} });
  return (
    <UserDetails
      query={query}
      actions={
        <>
          <Link to={urlRegistry.console.userRoles.path} params={{ userId }}>
            Roles
          </Link>
          <Link to={urlRegistry.console.userStatus.path} params={{ userId }}>
            Access
          </Link>
          <Link to={urlRegistry.console.userSessions.path} params={{ userId }}>
            Sessions
          </Link>
        </>
      }
    />
  );
}
