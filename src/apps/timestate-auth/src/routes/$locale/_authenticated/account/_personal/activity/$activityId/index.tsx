import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute } from "@tanstack/react-router";

import { ShellSectionState } from "@timestate/feature-shell-kit";
import { PersonalActivityDetail, useActivityGet } from "@timestate/module-activity/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute(
  "/$locale/_authenticated/account/_personal/activity/$activityId/",
)({
  component: ActivityDetail,
});
function ActivityDetail() {
  const { locale, activityId } = Route.useParams(),
    { session } = Route.useRouteContext();
  const query = useActivityGet(authScope(locale as SupportedLocale, session.id), {
    query: {},
    params: { id: activityId },
    body: {},
  });
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && <PersonalActivityDetail item={query.data} locale={locale} />}
    </ShellSectionState>
  );
}
