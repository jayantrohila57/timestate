import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";
import { resolveLegacyWebHref } from "@/lib/section-routing";

/** Keep unknown Library children in the protected section outlet. */
export const Route = createFileRoute("/$locale/_authenticated/library/$")({
  beforeLoad: ({ location, params }) => {
    const destination = resolveLegacyWebHref(location, params.locale);
    if (destination) throw redirect({ href: destination });
    throw notFound();
  },
  notFoundComponent: RouteNotFound,
});
