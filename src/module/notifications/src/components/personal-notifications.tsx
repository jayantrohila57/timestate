import type { ReactNode } from "react";
import type { z } from "zod";
import type { notificationList } from "../schema/notifications.schema.js";

import { getMessages } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

export function PersonalNotifications({
  data,
  empty,
  unreadCount,
  unreadOnly,
  onUnreadOnly,
  onRead,
  onReadAll,
  onPageChange,
  pending,
  locale,
}: {
  data: z.infer<typeof notificationList>;
  empty?: ReactNode;
  unreadCount: number;
  unreadOnly: boolean;
  onUnreadOnly: (value: boolean) => void;
  onRead: (id: string) => Promise<unknown>;
  onReadAll: () => Promise<unknown>;
  onPageChange: (offset: number) => void;
  pending: boolean;
  locale: string;
}) {
  const labels = getMessages(locale).AuthPersonal;
  return (
    <section aria-label={labels.notifications} className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={unreadCount > 0 ? "info" : "outline"}>
          {new Intl.NumberFormat(locale).format(unreadCount)} {labels.unread}
        </Badge>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={unreadOnly ? "secondary" : "outline"}
            aria-pressed={unreadOnly}
            onClick={() => onUnreadOnly(!unreadOnly)}
          >
            {labels.unreadOnly}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={pending || unreadCount === 0}
            onClick={() => {
              void onReadAll().catch(() => {});
            }}
          >
            {labels.markAllRead}
          </Button>
        </div>
      </div>
      {data.items.length === 0 ? (
        (empty ?? <p className="text-sm text-muted-foreground">{labels.noNotifications}</p>)
      ) : (
        <ul className="divide-y">
          {data.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1 basis-32">
                <p className="text-xs font-medium break-words">{item.message}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(item.createdAt).toLocaleString(locale)} ·{" "}
                  <Badge size="sm" variant={item.readAt ? "outline" : "info"}>
                    {item.readAt ? labels.read : labels.unread}
                  </Badge>
                </p>
              </div>
              {!item.readAt && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    void onRead(item.id).catch(() => {});
                  }}
                >
                  {labels.markRead}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {data.total === 0 ? 0 : data.offset + 1}–
          {Math.min(data.offset + data.items.length, data.total)} {labels.of} {data.total}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={data.offset === 0}
            onClick={() => onPageChange(Math.max(0, data.offset - data.limit))}
          >
            {labels.previous}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={data.offset + data.limit >= data.total}
            onClick={() => onPageChange(data.offset + data.limit)}
          >
            {labels.next}
          </Button>
        </div>
      </div>
    </section>
  );
}
