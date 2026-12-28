import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { resolveLegacyWebHref } from "@/lib/section-routing";

export const Route = createFileRoute("/$locale/$")({
  beforeLoad: ({ location, params }) => {
    const destination = resolveLegacyWebHref(location, params.locale);
    if (!destination) throw notFound();
    throw redirect({
      href: destination,
      reloadDocument: destination.startsWith("http://") || destination.startsWith("https://"),
    });
  },
});
