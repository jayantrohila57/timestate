import { createFileRoute } from "@tanstack/react-router";

import { PersonalRegionalPreference } from "@timestate/module-auth/client";

export const Route = createFileRoute("/$locale/_authenticated/settings/language-region/date-time/")(
  {
    component: Page,
  },
);
function Page() {
  const { locale } = Route.useParams();
  return <PersonalRegionalPreference locale={locale} kind="dateTime" />;
}
