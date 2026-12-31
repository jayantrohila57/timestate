import type { z } from "zod";
import type { activityStatsData } from "../schema/activity.stats.schema.js";

import { useRef, useState } from "react";

import { deviceDateTimeFormatter, deviceNumberFormatter } from "@timestate/feature-intl";
import { Button } from "@timestate/packages-ui/components/button";

import { activityLabels } from "./activity-labels.js";

function nextHeatmapCell(key: string, index: number, length: number, rtl: boolean) {
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  const direction = rtl ? -1 : 1;
  const offsets: Record<string, number> = {
    ArrowUp: -1,
    ArrowDown: 1,
    ArrowLeft: -7 * direction,
    ArrowRight: 7 * direction,
  };
  const step = offsets[key];
  return step === undefined ? null : Math.max(0, Math.min(length - 1, index + step));
}

export function PersonalActivityHeatmap({
  data,
  locale,
  selectedDate,
  onDateChange,
  maxDays = 91,
  description,
  compact = false,
}: {
  data: z.infer<typeof activityStatsData>;
  locale: string;
  selectedDate?: string | undefined;
  onDateChange?: ((date?: string) => void) | undefined;
  maxDays?: number;
  description?: string | undefined;
  compact?: boolean;
}) {
  const labels = activityLabels(locale);
  const number = deviceNumberFormatter(locale);
  const date = deviceDateTimeFormatter(locale, { timeZone: "UTC", dateStyle: "medium" });
  const days = data.bucket === "day" ? data.series.slice(-Math.min(366, Math.max(1, maxDays))) : [];
  const pad = days[0] ? (new Date(days[0].key).getUTCDay() + 6) % 7 : 0;
  const columns = Math.ceil((pad + days.length) / 7);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const [focused, setFocused] = useState<number>();
  const selectedIndex = selectedDate
    ? days.findIndex((day) => day.key.slice(0, 10) === selectedDate)
    : -1;
  const focusIndex = Math.min(
    days.length - 1,
    Math.max(0, focused ?? (selectedIndex >= 0 ? selectedIndex : days.length - 1)),
  );
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const monthStarts = days.flatMap((day, index) =>
    index === 0 || day.key.slice(0, 7) !== days[index - 1]?.key.slice(0, 7)
      ? [{ key: day.key, column: Math.floor((index + pad) / 7) + 1 }]
      : [],
  );
  // A partial initial month and the next month can start in the same week. Keep only the later label.
  const months = monthStarts.filter(
    (month, index) => month.column !== monthStarts[index + 1]?.column,
  );
  const maximum = Math.max(0, ...days.map((day) => day.count));
  const levelClass = ["bg-muted", "bg-primary/25", "bg-primary/45", "bg-primary/70", "bg-primary"];
  return (
    <section
      aria-label={labels.heatmap}
      data-slot="activity-heatmap"
      className={`grid min-w-0 gap-2 ${compact ? "" : "rounded-md border bg-muted/15 p-3"}`}
    >
      {!compact && (
        <div className="flex items-start justify-between gap-2">
          <div>
            {!compact && <h3 className="text-xs font-semibold">{labels.heatmap}</h3>}
            <p className="text-xs text-muted-foreground">
              {description ?? labels.heatmapDescription}
            </p>
          </div>
          <strong className="text-sm tabular-nums">
            {number.format(days.reduce((sum, day) => sum + day.count, 0))}{" "}
            <span className="text-xs font-normal text-muted-foreground">{labels.events}</span>
          </strong>
        </div>
      )}
      <div className="min-w-0 overflow-x-auto pb-1" data-slot="activity-heatmap-scroll">
        <div
          className={
            maxDays > 91 ? "min-w-[590px] max-w-[640px] grid gap-1" : "grid gap-1 max-w-[360px]"
          }
        >
          {columns > 0 && (
            <div
              className="grid w-full gap-0.5 text-[10px] leading-4 text-muted-foreground"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
              {months.map((month) => (
                <span
                  key={month.key}
                  className="whitespace-nowrap"
                  style={{ gridColumnStart: month.column, gridRowStart: 1 }}
                >
                  {monthFormat.format(new Date(month.key))}
                </span>
              ))}
            </div>
          )}
          <div className="grid w-full grid-flow-col grid-rows-7 auto-cols-[minmax(0,1fr)] gap-0.5">
            {Array.from({ length: pad }, (_, index) => (
              <span key={index} aria-hidden="true" />
            ))}
            {days.map((day, index) => {
              const dayKey = day.key.slice(0, 10);
              const title = `${date.format(new Date(day.key))}: ${number.format(day.count)} ${labels.events}`;
              const level = day.count === 0 ? 0 : Math.max(1, Math.ceil((day.count / maximum) * 4));
              const className = `aspect-square min-w-0 rounded-sm ${levelClass[level]} ${selectedDate === dayKey ? "ring-2 ring-ring ring-offset-1 ring-offset-background" : ""}`;
              return onDateChange ? (
                <button
                  key={day.key}
                  type="button"
                  title={title}
                  aria-label={title}
                  aria-pressed={selectedDate === dayKey}
                  ref={(element) => {
                    cells.current[index] = element;
                  }}
                  tabIndex={index === focusIndex ? 0 : -1}
                  onFocus={() => setFocused(index)}
                  onKeyDown={(event) => {
                    const next = nextHeatmapCell(
                      event.key,
                      index,
                      days.length,
                      Boolean(event.currentTarget.closest('[dir="rtl"]')),
                    );
                    if (next !== null) {
                      event.preventDefault();
                      setFocused(next);
                      cells.current[next]?.focus();
                    }
                  }}
                  className={`${className} cursor-pointer focus-visible:outline-2 focus-visible:outline-ring`}
                  onClick={() => onDateChange(selectedDate === dayKey ? undefined : dayKey)}
                />
              ) : (
                <span
                  key={day.key}
                  title={title}
                  aria-label={title}
                  role="img"
                  className={className}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1" aria-hidden="true">
          {labels.noActivity}
          {levelClass.map((color) => (
            <span key={color} className={`size-2.5 rounded-sm ${color}`} />
          ))}
          {number.format(maximum)}
        </div>
        {selectedDate && onDateChange && (
          <Button variant="ghost" size="sm" onClick={() => onDateChange()}>
            {labels.clearDate}
          </Button>
        )}
      </div>
    </section>
  );
}
