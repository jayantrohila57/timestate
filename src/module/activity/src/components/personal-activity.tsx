import type { ReactNode } from "react";
import type { z } from "zod";
import type { activityListData, activityRecord } from "../schema/activity.schema.js";

import { getMessages } from "@timestate/feature-intl";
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
  return (
    <section aria-label={labels.activity} className="space-y-3">
      <ul className="divide-y">
        {data.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm font-medium">{renderLink(item)}</div>
              <p className="text-xs text-muted-foreground">
                {new Date(item.occurredAt).toLocaleString(locale)} ·{" "}
                {item.targetType ?? labels.account}
              </p>
            </div>
            <span className="text-xs">{item.outcome ?? labels.recorded}</span>
          </li>
        ))}
      </ul>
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
    <dl className="grid gap-3 text-sm">
      {entries
        .filter(([, value]) => value !== null)
        .map(([label, value]) => (
          <div key={label} className="grid gap-1">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
