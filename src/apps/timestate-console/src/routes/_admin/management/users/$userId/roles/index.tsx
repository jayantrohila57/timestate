import { createFileRoute } from "@tanstack/react-router";

import { RoleAssignment, useRoleSet } from "@timestate/module-role/client";
import { useUserGet } from "@timestate/module-user/client";
import { DataPanel } from "@timestate/packages-ui/components/data-panel";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/users/$userId/roles/")({
  component: Page,
});
function Page() {
  const { session } = Route.useRouteContext();
  const { userId } = Route.useParams();
  const scope = authScope(session.id);
  const query = useUserGet(scope, { params: { id: userId }, query: {}, body: {} });
  const mutation = useRoleSet(scope);
  return (
    <DataPanel query={query} title="User permissions">
      {(u) => (
        <RoleAssignment
          key={u.roles.join(",")}
          name={u.name}
          current={u.roles}
          self={userId === session.id}
          onSave={(roles) =>
            mutation.mutateAsync({ params: { id: userId }, body: { roles }, query: {} })
          }
        />
      )}
    </DataPanel>
  );
}
