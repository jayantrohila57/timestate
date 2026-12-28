import { createFileRoute, Link } from "@tanstack/react-router";

import { RoleInventory, useRoleList } from "@timestate/module-role/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/roles/")({ component: Page });
function Page() {
  const { session } = Route.useRouteContext();
  const query = useRoleList(authScope(session.id), { query: {}, params: {}, body: {} });
  return (
    <RoleInventory
      query={query}
      link={(roleId) => (
        <Link to={urlRegistry.console.roleDetail.path} params={{ roleId }}>
          {roleId}
        </Link>
      )}
    />
  );
}
