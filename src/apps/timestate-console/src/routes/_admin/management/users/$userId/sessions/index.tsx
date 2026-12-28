import { createFileRoute } from "@tanstack/react-router";

import {
  SessionInventory,
  useSessionList,
  useSessionRevoke,
  useSessionRevokeAll,
} from "@timestate/module-session/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/_admin/management/users/$userId/sessions/")({
  component: Page,
});
function Page() {
  const { session } = Route.useRouteContext();
  const { userId } = Route.useParams();
  const scope = authScope(session.id);
  const query = useSessionList(scope, {
    params: { id: userId },
    query: { limit: 25, offset: 0, activeOnly: "true" },
    body: {},
  });
  const one = useSessionRevoke(scope);
  const all = useSessionRevokeAll(scope);
  return (
    <SessionInventory
      query={query}
      self={session.id === userId}
      onRevoke={(sessionId) =>
        one.mutateAsync({ params: { id: userId, sessionId }, query: {}, body: {} })
      }
      onRevokeAll={() => all.mutateAsync({ params: { id: userId }, query: {}, body: {} })}
    />
  );
}
