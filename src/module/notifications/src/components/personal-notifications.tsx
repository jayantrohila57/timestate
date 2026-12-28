import type { z } from "zod";
import type { notificationList } from "../schema/notifications.schema.js";

import { getMessages } from "@timestate/feature-intl";
import { Button } from "@timestate/packages-ui/components/button";

export function PersonalNotifications({
  data,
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
    <section aria-label={labels.notifications} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          {unreadCount} {labels.unread}
        </p>
        <div className="flex gap-2">
          <Button
            variant={unreadOnly ? "secondary" : "outline"}
            aria-pressed={unreadOnly}
            onClick={() => onUnreadOnly(!unreadOnly)}
          >
            {labels.unreadOnly}
          </Button>
          <Button
            variant="outline"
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
        <p className="text-sm text-muted-foreground">{labels.noNotifications}</p>
      ) : (
        <ul className="divide-y">
          {data.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium">{item.message}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(item.createdAt).toLocaleString(locale)} ·{" "}
                  {item.readAt ? labels.read : labels.unread}
                </p>
              </div>
              {!item.readAt && (
                <Button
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
      <div className="flex flex-wrap justify-between gap-3 text-xs">
        <p>
          {data.total === 0 ? 0 : data.offset + 1}–
          {Math.min(data.offset + data.items.length, data.total)} {labels.of} {data.total}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={data.offset === 0}
            onClick={() => onPageChange(Math.max(0, data.offset - data.limit))}
          >
            {labels.previous}
          </Button>
          <Button
            variant="outline"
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
