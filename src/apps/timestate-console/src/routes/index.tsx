import type { RouterContext } from "@/router-context";

import { createFileRoute, redirect } from "@tanstack/react-router";

import { authSessionQueryOptions } from "@/lib/auth-query";
import { sessionHasAdminRole } from "@/lib/session-roles";

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const { queryClient } = context as RouterContext;
    const session = await queryClient.fetchQuery(authSessionQueryOptions());
    if (session !== null && sessionHasAdminRole(session.roles)) {
      throw redirect({ to: "/dashboard" });
    }
    throw redirect({ to: "/sign-in" });
  },
});
