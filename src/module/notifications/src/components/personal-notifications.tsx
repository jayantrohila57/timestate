import type { ReactNode } from "react";
import type { z } from "zod";
import type {
  NotificationKind,
  NotificationStatus,
  notificationList,
  notificationRecord,
} from "../schema/notifications.schema.js";

import {
  Bell,
  BellDot,
  CheckCircle2,
  Clock3,
  FileCheck,
  FileUp,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";

import { MenuSelectField } from "@timestate/feature-field-kit";
import { getMessages } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

import { notificationKinds } from "../schema/notifications.schema.js";

export type PersonalNotificationsProps = {
  data: z.infer<typeof notificationList>;
  empty?: ReactNode;
  /** When the host provides its own page identity, render only the inbox actions here. */
  showPageIdentity?: boolean | undefined;
  unreadCount: number;
  status: NotificationStatus;
  kind: NotificationKind | "all";
  onStatusChange: (value: NotificationStatus) => void;
  onKindChange: (value: NotificationKind | "all") => void;
  onRead: (id: string) => Promise<unknown>;
  onMarkUnread: (id: string) => Promise<unknown>;
  onReadAll: () => Promise<unknown>;
  onPageChange: (offset: number) => void;
  onRefresh?: () => Promise<unknown>;
  refreshing?: boolean;
  pending: boolean;
  locale: string;
};

export function notificationPageOffset(total: number, limit: number, offset: number) {
  if (total <= 0) return 0;
  return Math.min(offset, Math.floor((total - 1) / limit) * limit);
}

const icons = {
  "upload.initiated": FileUp,
  "upload.staged": Clock3,
  "upload.completed": CheckCircle2,
  "upload.canceled": XCircle,
  "upload.failed": XCircle,
  "import.workflow": FileCheck,
} as const;

type NotificationItem = z.infer<typeof notificationRecord>;
function NotificationRow({
  item,
  title,
  locale,
  pending,
  onAction,
}: {
  item: NotificationItem;
  title: string;
  locale: string;
  pending: boolean;
  onAction: () => void;
}) {
  const { AuthPersonal: labels, AuthNotifications: settings } = getMessages(locale);
  const Icon = icons[item.kind];
  return (
    <li
      className="flex min-w-0 flex-wrap items-center gap-2.5 rounded-md border bg-background p-2.5"
      data-notification-kind={item.kind}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted/70 text-muted-foreground">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="min-w-0 flex-1 basis-36">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="break-words text-sm font-medium">{title}</p>
          <Badge variant={item.readAt ? "outline" : "info"}>
            {item.readAt ? labels.read : labels.unread}
          </Badge>
        </div>
        <p className="mt-0.5 break-words text-xs text-muted-foreground">{item.message}</p>
        <time dateTime={item.createdAt} className="mt-1 block text-xs text-muted-foreground">
          {new Date(item.createdAt).toLocaleString(locale)}
        </time>
      </div>
      <Button size="xs" variant="outline" disabled={pending} onClick={onAction}>
        {item.readAt ? (
          <BellDot aria-hidden className="size-3.5" />
        ) : (
          <CheckCircle2 aria-hidden className="size-3.5" />
        )}
        {item.readAt ? settings.markUnread : labels.markRead}
      </Button>
    </li>
  );
}

export function PersonalNotifications({
  data,
  empty,
  showPageIdentity = true,
  unreadCount,
  status,
  kind,
  onStatusChange,
  onKindChange,
  onRead,
  onMarkUnread,
  onReadAll,
  onPageChange,
  onRefresh,
  refreshing,
  pending,
  locale,
}: PersonalNotificationsProps) {
  const { AuthPersonal: labels, AuthNotifications: settings } = getMessages(locale);
  const [actionFailed, setActionFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const isBusy = pending || working;
  const correctedOffset = notificationPageOffset(data.total, data.limit, data.offset);
  useEffect(() => {
    if (correctedOffset !== data.offset) onPageChange(correctedOffset);
  }, [correctedOffset, data.offset, onPageChange]);
  const types: Record<NotificationKind, string> = {
    "upload.initiated": settings.uploadInitiated,
    "upload.staged": settings.uploadStaged,
    "upload.completed": settings.uploadCompleted,
    "upload.canceled": settings.uploadCanceled,
    "upload.failed": settings.uploadFailed,
    "import.workflow": settings.importWorkflow,
  };
  const statuses = [
    ["all", settings.all],
    ["unread", settings.unread],
    ["read", settings.read],
  ] as const;
  const format = new Intl.NumberFormat(locale);
  async function perform(action: () => Promise<unknown>) {
    if (isBusy) return;
    setActionFailed(false);
    setWorking(true);
    try {
      await action();
    } catch {
      setActionFailed(true);
    } finally {
      setWorking(false);
    }
  }
  return (
    <section aria-label={labels.notifications} className="grid min-w-0 gap-2.5">
      <div
        className={`flex min-w-0 flex-wrap items-center gap-2.5 ${showPageIdentity ? "rounded-md border bg-muted/20 p-3" : ""}`}
      >
        {showPageIdentity && (
          <>
            <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground">
              <Bell aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1 basis-32">
              <p className="text-sm font-medium">{settings.inboxTitle}</p>
              <p className="text-xs text-muted-foreground">{settings.inboxDescription}</p>
            </div>
          </>
        )}
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={unreadCount > 0 ? "info" : "outline"}>
            {format.format(unreadCount)} {labels.unread}
          </Badge>
          <Button
            variant="outline"
            size="xs"
            disabled={isBusy || unreadCount === 0}
            onClick={() => void perform(onReadAll)}
          >
            {labels.markAllRead}
          </Button>
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <fieldset className="flex rounded-md border bg-muted/15 p-0.5">
          <legend className="sr-only">{settings.statusFilter}</legend>
          {statuses.map(([value, title]) => (
            <Button
              key={value}
              size="xs"
              variant={status === value ? "secondary" : "ghost"}
              aria-pressed={status === value}
              onClick={() => {
                setActionFailed(false);
                onStatusChange(value);
              }}
            >
              {title}
            </Button>
          ))}
        </fieldset>
        <div className="flex min-w-0 items-center gap-1.5">
          <MenuSelectField
            label={settings.typeFilter}
            hideLabel
            compact
            className="min-w-28 max-w-48"
            value={kind}
            options={[
              { value: "all", label: settings.allTypes },
              ...notificationKinds.map((type) => ({ value: type, label: types[type] })),
            ]}
            onValueChange={(value) => {
              setActionFailed(false);
              if (value === "all" || notificationKinds.includes(value as NotificationKind))
                onKindChange(value as NotificationKind | "all");
            }}
          />
          {onRefresh && (
            <Button
              variant="outline"
              size="icon-xs"
              disabled={refreshing || isBusy}
              aria-label={settings.refresh}
              onClick={() => void perform(onRefresh)}
            >
              <RefreshCw aria-hidden className="size-3.5" />
            </Button>
          )}
        </div>
      </div>
      {actionFailed && (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive"
        >
          {settings.actionFailed}
        </p>
      )}
      {data.items.length === 0 && (status !== "all" || kind !== "all") && (
        <div className="rounded-md border bg-muted/15 py-8 text-center">
          <p className="text-sm font-medium">{settings.noMatching}</p>
          <p className="mt-1 text-xs text-muted-foreground">{settings.noMatchingDescription}</p>
        </div>
      )}
      {data.items.length === 0 &&
        status === "all" &&
        kind === "all" &&
        (empty ?? <p className="text-sm text-muted-foreground">{labels.noNotifications}</p>)}
      {data.items.length > 0 && (
        <ul
          aria-label={labels.notifications}
          className="grid min-w-0 list-none gap-1.5 rounded-lg border bg-muted/15 p-1.5"
        >
          {data.items.map((item) => (
            <NotificationRow
              key={item.id}
              item={item}
              title={types[item.kind]}
              locale={locale}
              pending={isBusy}
              onAction={() =>
                void perform(() => (item.readAt ? onMarkUnread(item.id) : onRead(item.id)))
              }
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          {format.format(data.items.length ? data.offset + 1 : 0)}–
          {format.format(
            data.items.length ? Math.min(data.offset + data.items.length, data.total) : 0,
          )}{" "}
          {labels.of} {format.format(data.total)}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant="outline"
            size="xs"
            disabled={data.offset === 0 || isBusy}
            onClick={() => onPageChange(Math.max(0, data.offset - data.limit))}
          >
            {labels.previous}
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={data.offset + data.limit >= data.total || isBusy}
            onClick={() => onPageChange(data.offset + data.limit)}
          >
            {labels.next}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{settings.inAppOnly}</p>
    </section>
  );
}
