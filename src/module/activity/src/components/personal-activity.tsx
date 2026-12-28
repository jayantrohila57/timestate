import type { ReactNode } from "react";
import type { z } from "zod";
import type { activityListData, activityRecord } from "../schema/activity.schema.js";

import { getMessages } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

type Activity = z.infer<typeof activityRecord>;
export function PersonalActivityList({
  data,
  renderLink,
  onPageChange,
  locale,
}: {
  data: z.infer<typeof activityListData>;
  renderLink: (item: Activity) => ReactNode;
  onPageChange: (offset: number) => void;
  locale: string;
}) {
  const labels = getMessages(locale).AuthPersonal;
  const sections = new Map<string, Activity[]>();
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: "short" });
  for (const item of data.items) {
    const date = dateFormat.format(new Date(item.occurredAt));
    const group = sections.get(date) ?? [];
    group.push(item);
    sections.set(date, group);
  }
  const statusLabels = getMessages(locale).AuthSections;
  const outcomes = {
    success: { variant: "success", label: statusLabels.activitySuccess },
    failed: { variant: "warning", label: statusLabels.activityFailed },
    error: { variant: "error", label: statusLabels.activityError },
    recorded: { variant: "outline", label: labels.recorded },
  } as const;
  return (
    <section aria-label={labels.activity} className="grid min-w-0 gap-4">
      {Array.from(sections, ([date, items]) => (
        <section key={date} className="grid min-w-0 gap-2" data-slot="activity-day">
          <h3 className="text-xs font-medium text-muted-foreground">{date}</h3>
          <ol className="ms-2 border-s ps-4 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="relative min-w-0 grid gap-1" data-slot="activity-event">
                <span
                  aria-hidden="true"
                  className="absolute -start-[21px] top-1.5 size-2.5 rounded-full border bg-background"
                />
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 text-xs font-medium break-words">{renderLink(item)}</div>
                  <Badge variant={outcomes[item.outcome ?? "recorded"].variant}>
                    {outcomes[item.outcome ?? "recorded"].label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground break-words">
                  <time dateTime={item.occurredAt}>
                    {timeFormat.format(new Date(item.occurredAt))}
                  </time>{" "}
                  · {item.targetType ?? labels.account}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {data.total === 0 ? 0 : data.offset + 1}–
          {Math.min(data.offset + data.items.length, data.total)} {labels.of} {data.total}
        </p>
        <div className="flex gap-2">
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
export function PersonalActivityDetail({ item, locale }: { item: Activity; locale: string }) {
  const labels = getMessages(locale).AuthPersonal;
  const entries = [
    [labels.action, item.actionId],
    [labels.outcome, item.outcome ?? labels.recorded],
    [labels.time, new Date(item.occurredAt).toLocaleString(locale)],
    [labels.targetType, item.targetType],
    [labels.targetId, item.targetId],
    [labels.resultCode, item.code],
  ] as const;
  return (
    <dl className="grid min-w-0 divide-y text-xs">
      {entries
        .filter(([, value]) => value !== null)
        .map(([label, value]) => (
          <div
            key={label}
            className="grid min-w-0 gap-1 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
