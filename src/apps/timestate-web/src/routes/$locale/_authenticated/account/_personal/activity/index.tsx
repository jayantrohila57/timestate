import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { ShellSectionState } from "@timestate/feature-shell-kit";
import { PersonalActivityList, useActivityList } from "@timestate/module-activity/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal/activity/")({
  component: ActivityPage,
});
function ActivityPage() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext();
  const [offset, setOffset] = useState(0);
  const query = useActivityList(authScope(locale as SupportedLocale, session.id), {
    query: { limit: 25, offset },
    params: {},
    body: {},
  });
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data?.total) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && (
        <PersonalActivityList
          data={query.data}
          locale={locale}
          onPageChange={setOffset}
          renderLink={(item) => (
            <Link
              to={urlRegistry.web.accountActivityDetail.path}
              params={{ locale, activityId: item.id }}
            >
              {item.actionId}
            </Link>
          )}
        />
      )}
    </ShellSectionState>
  );
}
