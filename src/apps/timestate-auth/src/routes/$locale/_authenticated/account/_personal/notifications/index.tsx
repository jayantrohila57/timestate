import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { ShellSectionState } from "@timestate/feature-shell-kit";
import {
  PersonalNotifications,
  useNotificationList,
  useNotificationMarkAllRead,
  useNotificationMarkRead,
  useNotificationUnreadCount,
} from "@timestate/module-notifications/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal/notifications/")({
  component: NotificationsPage,
});
function NotificationsPage() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext();
  const [offset, setOffset] = useState(0),
    [unread, setUnread] = useState(false);
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = useNotificationList(scope, {
    query: { limit: 25, offset, ...(unread ? { unread: "true" as const } : {}) },
    params: {},
    body: {},
  });
  const count = useNotificationUnreadCount(scope, { query: {}, params: {}, body: {} });
  const mark = useNotificationMarkRead(scope),
    all = useNotificationMarkAllRead(scope);
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending || count.isPending) state = "loading";
  else if (query.isError || count.isError) state = "error";
  else if (query.data && count.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && count.data && (
        <PersonalNotifications
          data={query.data}
          unreadCount={count.data.count}
          unreadOnly={unread}
          onUnreadOnly={(value) => {
            setUnread(value);
            setOffset(0);
          }}
          pending={mark.isPending || all.isPending}
          onRead={(id) => mark.mutateAsync({ query: {}, params: { id }, body: {} })}
          onReadAll={() => all.mutateAsync({ query: {}, params: {}, body: {} })}
          onPageChange={setOffset}
          locale={locale}
        />
      )}
    </ShellSectionState>
  );
}
