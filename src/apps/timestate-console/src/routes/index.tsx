import type { RouterContext } from "@/router-context";

import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authSessionQueryOptions } from "@/lib/auth-query";
import { consoleLoginUrl } from "@/lib/console-auth-redirect";
import { sessionHasAdminRole } from "@/lib/session-roles";

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const { queryClient } = context as RouterContext;
    const session = await queryClient.fetchQuery(authSessionQueryOptions());
    if (session !== null && sessionHasAdminRole(session.roles)) {
      throw redirect({ to: urlRegistry.console.dashboard.path });
    }
    if (session !== null) throw redirect({ to: urlRegistry.console.forbidden.path });
    throw redirect({ href: consoleLoginUrl(), reloadDocument: true, replace: true });
  },
});
