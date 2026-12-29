import { Gauge, HardDrive, LockKeyhole, Zap } from "lucide-react";

import { Badge } from "./badge.js";
import { Card } from "./card.js";
import { DistributionBar, type DistributionSegment } from "./distribution-bar.js";

type QuotaAllowanceProps = {
  used: number;
  reserved: number;
  remaining: number;
  limit: number;
  locale?: string;
  kind?: "storage" | "tokens";
  format: (value: number) => string;
  labels: { title: string; used: string; reserved: string; remaining: string };
  segments?: DistributionSegment[];
};

/** Shared compact capacity card. Exact quantities stay visible even for very small shares. */
export function QuotaAllowance({
  used,
  reserved,
  remaining,
  limit,
  labels,
  format,
  locale,
  kind,
  segments,
}: QuotaAllowanceProps) {
  const TitleIcon = kind === "storage" ? HardDrive : kind === "tokens" ? Zap : Gauge;
  const consumed = Math.min(limit, used + reserved);
  const ratio = limit > 0 ? consumed / limit : 0;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const percentLabel =
    consumed > 0 && ratio < 0.001 ? `<${percent.format(0.001)}` : percent.format(ratio);
  const chart = segments ?? [
    { name: labels.used, value: used, color: "var(--primary)" },
    {
      name: labels.reserved,
      value: reserved,
      color: "color-mix(in oklab,var(--primary) 35%,transparent)",
    },
    { name: labels.remaining, value: remaining, color: "var(--border)" },
  ];
  return (
    <Card className="grid min-w-0 gap-3 rounded-md p-4 shadow-none! before:hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
          <TitleIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          {labels.title}
        </h3>
        <Badge variant="secondary" size="sm" className="tabular-nums">
          {percentLabel}
        </Badge>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-1.5">
          <strong className="text-xl font-semibold tabular-nums">{format(used)}</strong>
          <span className="text-sm text-muted-foreground tabular-nums">/ {format(limit)}</span>
        </div>
        <span className="text-xs text-muted-foreground">{labels.used}</span>
      </div>
      <DistributionBar
        segments={chart}
        showLegend={false}
        aria-hidden="true"
        className="[&_[role=img]]:h-3"
      />
      <meter
        className="sr-only"
        min={0}
        max={limit}
        value={consumed}
        aria-label={labels.title}
        aria-valuetext={`${labels.used}: ${format(used)}; ${labels.reserved}: ${format(reserved)}; ${labels.remaining}: ${format(remaining)}`}
      />
      <dl className="grid grid-cols-2 gap-3 border-t pt-3">
        <div className="grid min-w-0 gap-1">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <Gauge aria-hidden="true" className="size-4 shrink-0" />
            {labels.remaining}
          </dt>
          <dd className="text-base font-semibold tabular-nums wrap-break-word">
            {format(remaining)}
          </dd>
        </div>
        <div className="grid min-w-0 gap-1">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <LockKeyhole aria-hidden="true" className="size-4 shrink-0" />
            {labels.reserved}
          </dt>
          <dd className="text-base font-semibold tabular-nums wrap-break-word">
            {format(reserved)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
