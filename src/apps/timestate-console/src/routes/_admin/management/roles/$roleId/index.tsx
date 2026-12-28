import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { RolePermissions, useRoleGet } from "@timestate/module-role/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/roles/$roleId/")({
  beforeLoad: ({ params }) => {
    if (!z.enum(["admin", "user", "viewer"]).safeParse(params.roleId).success) throw notFound();
  },
  component: Page,
});
function Page() {
  const { session } = Route.useRouteContext();
  const { roleId } = Route.useParams();
  const id = z.enum(["admin", "user", "viewer"]).parse(roleId);
  const query = useRoleGet(authScope(session.id), { query: {}, params: { id }, body: {} });
  return <RolePermissions query={query} />;
}
