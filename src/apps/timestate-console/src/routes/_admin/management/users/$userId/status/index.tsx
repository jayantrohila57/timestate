import { createFileRoute } from "@tanstack/react-router";

import {
  UserAccess,
  useUserGet,
  useUserSuspend,
  useUserUnsuspend,
} from "@timestate/module-user/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/users/$userId/status/")({
  component: Page,
});
function Page() {
  const { session } = Route.useRouteContext();
  const { userId } = Route.useParams();
  const scope = authScope(session.id);
  const input = { params: { id: userId }, query: {}, body: {} };
  const query = useUserGet(scope, input);
  const suspend = useUserSuspend(scope);
  const restore = useUserUnsuspend(scope);
  return (
    <UserAccess
      query={query}
      self={userId === session.id}
      onSuspend={() => suspend.mutateAsync(input)}
      onRestore={() => restore.mutateAsync(input)}
    />
  );
}
