import type { ReactNode } from "react";
import type { z } from "zod";
import type { activityListData, activityRecord } from "../schema/activity.schema.js";

import {
  deviceDateTimeFormatter,
  deviceNumberFormatter,
  getMessages,
} from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

import { activityGroups } from "../schema/activity.groups.js";
import { activityActionLabel, activityLabels, preferenceCategoryLabel } from "./activity-labels.js";

type ActivityOutcome = "success" | "failed" | "error";
export function PersonalActivityFilters({
  locale,
  actionId,
  outcome,
  onActionIdChange,
  onOutcomeChange,
  onRefresh,
  refreshing,
}: {
  locale: string;
  actionId?: string | undefined;
  outcome?: ActivityOutcome | undefined;
  onActionIdChange: (value?: string) => void;
  onOutcomeChange: (value?: ActivityOutcome) => void;
  onRefresh?: (() => void) | undefined;
  refreshing?: boolean | undefined;
}) {
  const labels = activityLabels(locale);
  const status = getMessages(locale).AuthSections;
  const selectClass =
    "h-8 min-w-0 w-full rounded-md border border-input bg-background px-2 text-xs";
  return (
    <div className="flex min-w-0 flex-wrap items-end gap-2 rounded-md border bg-muted/15 p-3">
      <label className="grid min-w-0 flex-1 gap-1 text-xs text-muted-foreground">
        {labels.actionFilter}
        <select
          className={selectClass}
          value={actionId ?? ""}
          onChange={(e) => onActionIdChange(e.target.value || undefined)}
        >
          <option value="">{labels.allActions}</option>
          {activityGroups.map((group) => (
            <optgroup label={labels[group.label]} key={group.label}>
              <option value={`group:${group.id}`}>
                {labels.allActions} · {labels[group.label]}
              </option>
              {Object.keys(group.actions).map((id) => (
                <option key={id} value={id}>
                  {activityActionLabel(id, locale)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="grid min-w-0 flex-1 gap-1 text-xs text-muted-foreground">
        {labels.outcomeFilter}
        <select
          className={selectClass}
          value={outcome ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            onOutcomeChange(
              value === "success" || value === "failed" || value === "error" ? value : undefined,
            );
          }}
        >
          <option value="">{labels.allOutcomes}</option>
          <option value="success">{status.activitySuccess}</option>
          <option value="failed">{status.activityFailed}</option>
          <option value="error">{status.activityError}</option>
        </select>
      </label>
      {onRefresh && (
        <Button size="sm" variant="outline" disabled={refreshing} onClick={onRefresh}>
          {labels.refresh}
        </Button>
      )}
    </div>
  );
}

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
  const dateFormat = deviceDateTimeFormatter(locale, { dateStyle: "long" });
  const timeFormat = deviceDateTimeFormatter(locale, { timeStyle: "short" });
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
        <section
          key={date}
          className="grid min-w-0 gap-2 rounded-md border bg-muted/15 p-3"
          data-slot="activity-day"
        >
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
                  ·{" "}
                  {item.actionId === "report.preferencechange"
                    ? preferenceCategoryLabel(item.targetId, locale)
                    : (item.targetType ?? labels.account)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {deviceNumberFormatter(locale).format(data.total === 0 ? 0 : data.offset + 1)}–
          {deviceNumberFormatter(locale).format(
            Math.min(data.offset + data.items.length, data.total),
          )}{" "}
          {labels.of} {deviceNumberFormatter(locale).format(data.total)}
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
  const activity = activityLabels(locale);
  const statuses = getMessages(locale).AuthSections;
  const status = {
    success: statuses.activitySuccess,
    failed: statuses.activityFailed,
    error: statuses.activityError,
    recorded: labels.recorded,
  }[item.outcome ?? "recorded"];
  const reported = item.actionId === "report.preferencechange";
  const entries = [
    [labels.action, activityActionLabel(item.actionId, locale)],
    [labels.outcome, status],
    [
      labels.time,
      deviceDateTimeFormatter(locale, { dateStyle: "medium", timeStyle: "short" }).format(
        new Date(item.occurredAt),
      ),
    ],
    [
      labels.targetType,
      reported ? preferenceCategoryLabel(item.targetId, locale) : item.targetType,
    ],
    [labels.resultCode, item.code && /^[A-Z][A-Z0-9_]{0,63}$/.test(item.code) ? item.code : null],
  ] as const;
  return (
    <div className="grid min-w-0 gap-3 rounded-md border bg-muted/15 p-3">
      {reported && <p className="text-xs text-muted-foreground">{activity.browserReported}</p>}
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
    </div>
  );
}
