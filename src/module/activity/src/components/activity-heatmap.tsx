import type { z } from "zod";
import type { activityStatsData } from "../schema/activity.stats.schema.js";

import { deviceDateTimeFormatter, deviceNumberFormatter } from "@timestate/feature-intl";
import { Button } from "@timestate/packages-ui/components/button";

import { activityLabels } from "./activity-labels.js";

export function PersonalActivityHeatmap({
  data,
  locale,
  selectedDate,
  onDateChange,
}: {
  data: z.infer<typeof activityStatsData>;
  locale: string;
  selectedDate?: string | undefined;
  onDateChange?: ((date?: string) => void) | undefined;
}) {
  const labels = activityLabels(locale);
  const number = deviceNumberFormatter(locale);
  const date = deviceDateTimeFormatter(locale, { timeZone: "UTC", dateStyle: "medium" });
  const days = data.bucket === "day" ? data.series.slice(-91) : [];
  const pad = days[0] ? (new Date(days[0].key).getUTCDay() + 6) % 7 : 0;
  const columns = Math.ceil((pad + days.length) / 7);
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const months = days.flatMap((day, index) =>
    index === 0 || day.key.slice(0, 7) !== days[index - 1]?.key.slice(0, 7)
      ? [{ key: day.key, column: Math.floor((index + pad) / 7) + 1 }]
      : [],
  );
  const maximum = Math.max(0, ...days.map((day) => day.count));
  const levelClass = ["bg-muted", "bg-primary/25", "bg-primary/45", "bg-primary/70", "bg-primary"];
  return (
    <section
      aria-label={labels.heatmap}
      data-slot="activity-heatmap"
      className="grid min-w-0 gap-3 rounded-md border bg-muted/15 p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold">{labels.heatmap}</h3>
          <p className="text-xs text-muted-foreground">{labels.heatmapDescription}</p>
        </div>
        <strong className="text-sm tabular-nums">
          {number.format(days.reduce((sum, day) => sum + day.count, 0))}{" "}
          <span className="text-xs font-normal text-muted-foreground">{labels.events}</span>
        </strong>
      </div>
      {columns > 0 && (
        <div
          className="grid w-full max-w-[360px] gap-1 text-[10px] text-muted-foreground"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {months.map((month) => (
            <span
              key={month.key}
              className="whitespace-nowrap"
              style={{ gridColumnStart: month.column }}
            >
              {monthFormat.format(new Date(month.key))}
            </span>
          ))}
        </div>
      )}
      <div className="grid w-full max-w-[360px] grid-flow-col grid-rows-7 auto-cols-[minmax(0,1fr)] gap-1">
        {Array.from({ length: pad }, (_, index) => (
          <span key={index} aria-hidden="true" />
        ))}
        {days.map((day) => {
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
              className={`${className} cursor-pointer focus-visible:outline-2 focus-visible:outline-ring`}
              onClick={() => onDateChange(selectedDate === dayKey ? undefined : dayKey)}
            />
          ) : (
            <span key={day.key} title={title} aria-label={title} role="img" className={className} />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1" aria-hidden="true">
          {labels.noActivity}
          {levelClass.map((color) => (
            <span key={color} className={`size-3 rounded-sm ${color}`} />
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
