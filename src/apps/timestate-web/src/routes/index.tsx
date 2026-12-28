import { createFileRoute, redirect } from "@tanstack/react-router";

import { defaultLocale } from "@timestate/feature-intl";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({
      to: "/$locale",
      params: { locale: defaultLocale },
    });
  },
});
