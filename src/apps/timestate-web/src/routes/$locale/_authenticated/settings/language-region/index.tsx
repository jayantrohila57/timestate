import { createFileRoute, redirect } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/settings/language-region/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: urlRegistry.web.language.path,
      params: { locale: params.locale },
      replace: true,
    });
  },
});
