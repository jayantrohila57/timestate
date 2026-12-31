import type { SupportedLocale } from "@timestate/feature-intl";

import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BellIcon, CheckIcon, CircleIcon } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { useUiActionBindings } from "@timestate/feature-shell-kit";
import {
  listQueryOptions,
  unreadCountQueryOptions,
  useNotificationMarkAllRead,
  useNotificationMarkRead,
  useNotificationMarkUnread,
} from "@timestate/module-notifications/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Popover,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@timestate/packages-ui/components/popover";

import { authScope } from "@/lib/auth-scope";

const empty = { query: {}, params: {}, body: {} };
export function NotificationBell({
  locale,
  actorId,
}: {
  locale: SupportedLocale;
  actorId: string;
}) {
  const t = useTranslations("AuthNotifications");
  const labels = useTranslations("AuthPersonal");
  const scope = authScope(locale, actorId);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const count = useQuery({ ...unreadCountQueryOptions(scope, empty), refetchInterval: 30000 });
  const recent = useQuery({
    ...listQueryOptions(scope, { ...empty, query: { limit: 5, offset: 0, status: "all" } }),
    enabled: open,
    refetchInterval: open ? 30000 : false,
  });
  const mark = useNotificationMarkRead(scope);
  const unread = useNotificationMarkUnread(scope);
  const all = useNotificationMarkAllRead(scope);
  const pending = mark.isPending || unread.isPending || all.isPending;
  const unreadCount = count.data?.count ?? 0;
  const invoke = (operation: () => Promise<unknown>) => {
    setFailed(false);
    void operation().catch(() => setFailed(true));
  };
  const actions = useUiActionBindings([
    {
      id: "ui.notifications.open",
      label: t("inboxTitle"),
      scope: "global",
      exposure: "searchable",
      run: () => setOpen(true),
    },
    {
      id: "ui.notifications.mark-all-read",
      label: labels("markAllRead"),
      scope: "global",
      exposure: "searchable",
      canRun: () =>
        pending || unreadCount === 0
          ? { enabled: false, reason: t("noMatching") }
          : { enabled: true },
      run: async () => {
        await all.mutateAsync(empty);
      },
    },
  ]);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            className="relative shrink-0"
            variant="outline"
            size="icon"
            aria-label={`${t("inboxTitle")} (${unreadCount} ${t("unread")})`}
          >
            <BellIcon aria-hidden className="size-4" />
            {unreadCount > 0 && (
              <span
                aria-hidden
                className="absolute -end-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Button>
        }
      />
      <PopoverPopup align="end" className="w-[min(22rem,calc(100vw-1.5rem))]">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <PopoverTitle className="text-sm">{t("inboxTitle")}</PopoverTitle>
            <Button
              size="xs"
              variant="ghost"
              disabled={pending || unreadCount === 0}
              onClick={() => invoke(() => actions("ui.notifications.mark-all-read"))}
            >
              {labels("markAllRead")}
            </Button>
          </div>
          {recent.isPending && (
            <p className="text-xs text-muted-foreground">{t("loadingRecent")}</p>
          )}
          {recent.isError && (
            <Button size="xs" variant="outline" onClick={() => void recent.refetch()}>
              {t("retry")}
            </Button>
          )}
          {recent.data?.items.length === 0 && (
            <p className="py-3 text-xs text-muted-foreground">{t("noMatching")}</p>
          )}
          <ul className="max-h-[min(21rem,50vh)] divide-y overflow-y-auto">
            {recent.data?.items.map((item) => (
              <li key={item.id} className="flex items-center gap-2 py-2">
                <span
                  className={`size-1.5 shrink-0 rounded-full ${item.readAt ? "bg-muted" : "bg-primary"}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-xs font-medium">{item.message}</p>
                  <time dateTime={item.createdAt} className="text-[11px] text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString(locale)}
                  </time>
                </div>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  disabled={pending}
                  aria-label={item.readAt ? t("markUnread") : labels("markRead")}
                  onClick={() =>
                    invoke(() =>
                      (item.readAt ? unread : mark).mutateAsync({
                        ...empty,
                        params: { id: item.id },
                      }),
                    )
                  }
                >
                  {item.readAt ? <CircleIcon aria-hidden /> : <CheckIcon aria-hidden />}
                </Button>
              </li>
            ))}
          </ul>
          {failed && (
            <p role="alert" className="text-xs text-destructive">
              {t("actionFailed")}
            </p>
          )}
          <Link
            to={urlRegistry.web.notifications.path}
            params={{ locale }}
            onClick={() => setOpen(false)}
            className="block rounded-md border p-2 text-center text-xs font-medium hover:bg-muted focus-visible:outline-ring"
          >
            {t("viewAll")}
          </Link>
        </div>
      </PopoverPopup>
    </Popover>
  );
}
