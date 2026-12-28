import type {
  RouteBadge,
  RouteBadgeTone,
  RouteBadgeVariant,
} from "@timestate/packages-config/url-registry";
import type { RoutePresentation } from "./store.js";

import { useFormatter, useTranslations } from "use-intl";

const badgeStyles: Record<RouteBadgeTone, Record<RouteBadgeVariant, string>> = {
  neutral: {
    subtle: "bg-muted text-muted-foreground",
    outline: "border-border text-foreground",
    solid: "bg-foreground text-background",
  },
  info: {
    subtle: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    outline: "border-blue-500/50 text-blue-700 dark:text-blue-300",
    solid: "bg-blue-700 text-white dark:bg-blue-300 dark:text-blue-950",
  },
  success: {
    subtle: "bg-green-500/15 text-green-700 dark:text-green-300",
    outline: "border-green-500/50 text-green-700 dark:text-green-300",
    solid: "bg-green-700 text-white dark:bg-green-300 dark:text-green-950",
  },
  warning: {
    subtle: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    outline: "border-amber-500/50 text-amber-800 dark:text-amber-300",
    solid: "bg-amber-700 text-white dark:bg-amber-300 dark:text-amber-950",
  },
  danger: {
    subtle: "bg-red-500/15 text-red-700 dark:text-red-300",
    outline: "border-red-500/50 text-red-700 dark:text-red-300",
    solid: "bg-red-700 text-white dark:bg-red-300 dark:text-red-950",
  },
};

export type RouteIndicatorsProps = {
  count?: number | undefined;
  countText?: string | undefined;
  countLabel?: string | undefined;
  badge?: Readonly<RouteBadge> | undefined;
  badgeLabel?: string | undefined;
};

/** Compact indicator leaf. Localization remains the responsibility of the caller. */
export function RouteIndicators({
  count,
  countText,
  countLabel,
  badge,
  badgeLabel,
}: RouteIndicatorsProps) {
  const hasCount = typeof count === "number" && Number.isSafeInteger(count) && count >= 0;
  if (!(hasCount || (badge && badgeLabel))) return null;
  return (
    <span data-slot="route-indicators" className="ms-auto inline-flex shrink-0 items-center gap-1">
      {hasCount && (
        <span className="inline-flex min-w-4 items-center justify-center rounded bg-muted px-1 text-[0.6875rem] leading-4 font-medium tabular-nums text-muted-foreground">
          {countLabel ? (
            <>
              <span aria-hidden="true">{countText ?? count}</span>
              <span className="sr-only">{countLabel}</span>
            </>
          ) : (
            (countText ?? count)
          )}
        </span>
      )}
      {badge && badgeLabel && (
        <span
          className={`inline-flex rounded border ${badge.variant === "outline" ? "" : "border-transparent"} px-1 text-[0.6875rem] leading-4 font-medium ${badgeStyles[badge.tone][badge.variant ?? "subtle"]}`}
        >
          {badgeLabel}
        </span>
      )}
    </span>
  );
}

export function LocalizedRouteIndicators({ presentation }: { presentation: RoutePresentation }) {
  const t = useTranslations();
  const formatter = useFormatter();
  const count = presentation.count;
  const badge = presentation.badge;
  const countLabel =
    count !== undefined && presentation.countLabelKey
      ? t(presentation.countLabelKey, { count })
      : undefined;
  return (
    <RouteIndicators
      count={count}
      countText={count !== undefined ? formatter.number(count) : undefined}
      countLabel={countLabel}
      badge={badge}
      badgeLabel={badge ? t(badge.labelKey) : undefined}
    />
  );
}
