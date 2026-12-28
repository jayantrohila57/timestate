import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { resolveLegacyAuthHref } from "@/lib/section-routing";

export const Route = createFileRoute("/$locale/$")({
  beforeLoad: ({ location, params }) => {
    const destination = resolveLegacyAuthHref(location, params.locale);
    if (!destination) throw notFound();
    throw redirect({ href: destination });
  },
});
