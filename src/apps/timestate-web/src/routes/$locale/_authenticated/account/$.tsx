import { createFileRoute, notFound } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";

/** Keep unknown Account children in the protected section outlet. */
export const Route = createFileRoute("/$locale/_authenticated/account/$")({
  beforeLoad: () => {
    throw notFound();
  },
  notFoundComponent: RouteNotFound,
});
