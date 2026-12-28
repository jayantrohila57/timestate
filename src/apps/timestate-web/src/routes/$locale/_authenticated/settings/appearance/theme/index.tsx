import { createFileRoute } from "@tanstack/react-router";

import { useShellTheme } from "@timestate/feature-shell-kit";
import { PersonalTheme } from "@timestate/module-auth/client";

export const Route = createFileRoute("/$locale/_authenticated/settings/appearance/theme/")({
  component: Page,
});
function Page() {
  const { locale } = Route.useParams();
  const { theme, setTheme } = useShellTheme();
  return <PersonalTheme locale={locale} theme={theme} setTheme={setTheme} />;
}
