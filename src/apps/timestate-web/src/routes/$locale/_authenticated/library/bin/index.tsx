import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/library/bin/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.web.library.path,
      params: { locale: params.locale },
      search: { perspective: "bin" },
      replace: true,
    });
  },
});
