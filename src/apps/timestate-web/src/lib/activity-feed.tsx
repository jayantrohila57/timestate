import type { SupportedLocale } from "@timestate/feature-intl";
import type { FeedCategory, FeedItem, FeedOutcome } from "@timestate/module-activity/client";

import {
  ActivityIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PlugIcon,
  RefreshCwIcon,
  SparklesIcon,
  UserCircleIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { z } from "zod";

import { FieldKit, TextField } from "@timestate/feature-field-kit";
import { deviceDateTimeFormatter, deviceNumberFormatter } from "@timestate/feature-intl";
import { ShellKit, ShellPageEmptyState, ShellSectionState } from "@timestate/feature-shell-kit";
import {
  activityActionLabel,
  feedActionIds,
  feedCategoryIds,
  feedOutcome,
  PersonalActivityHeatmap,
  useActivityFeedGet,
  useActivityFeedList,
  useActivityFeedStats,
} from "@timestate/module-activity/client";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

import { authScope } from "@/lib/auth-scope";
import { FilterKit, PaginationKit, type PaginationState } from "@/lib/listing-kits";

const icons = {
  resource: FolderIcon,
  account: UserCircleIcon,
  ai: SparklesIcon,
  mcp: PlugIcon,
  other: ActivityIcon,
} as const;
const tones = {
  resource: "text-blue-600 dark:text-blue-400",
  account: "text-emerald-600 dark:text-emerald-400",
  ai: "text-violet-600 dark:text-violet-400",
  mcp: "text-amber-700 dark:text-amber-400",
  other: "text-muted-foreground",
} as const;
const variants = {
  success: "success",
  failed: "warning",
  error: "error",
  recorded: "outline",
  pending: "warning",
  canceled: "outline",
  timeout: "warning",
  rate_limited: "warning",
} as const;

function useFeedLabels(locale: string) {
  const t = useTranslations("AuthActivityFeed");
  const action = (id: string) => {
    const key = `actions.${id.replaceAll(".", "_")}`;
    return t.has(key) ? t(key) : activityActionLabel(id, locale);
  };
  const resource = (item: FeedItem) => {
    if (item.preference) {
      const pref = preferenceLabel(item.preference);
      return pref;
    }
    const key = item.resource ? `resources.${item.resource}` : null;
    return key && t.has(key) ? t(key) : null;
  };
  // Keep preference display values restricted to the known field names from the API.
  const prefs = useTranslations("AuthActivity");
  function preferenceLabel(key: string) {
    const label = key === "number-format" ? "numberFormat" : key;
    return prefs.has(label) ? prefs(label) : t("notRecorded");
  }
  return { t, action, resource };
}
function ActivityIconBadge({ category }: { category: FeedCategory }) {
  const Icon = icons[category];
  return (
    <span
      aria-hidden
      className={`grid size-8 shrink-0 place-items-center rounded-md bg-muted ${tones[category]}`}
    >
      <Icon className="size-4" />
    </span>
  );
}
export function ActivityFeedRow({
  item,
  locale,
  onOpen,
}: {
  item: FeedItem;
  locale: string;
  onOpen: (id: string) => void;
}) {
  const { t, action, resource } = useFeedLabels(locale);
  const time = deviceDateTimeFormatter(locale, { timeStyle: "short" }).format(
    new Date(item.occurredAt),
  );
  const number = deviceNumberFormatter(locale);
  const tokens =
    item.inputTokens !== null && item.outputTokens !== null
      ? item.inputTokens + item.outputTokens
      : (item.inputTokens ?? item.outputTokens);
  return (
    <li data-slot="activity-feed-row" className="border-b border-border/70 last:border-b-0">
      <button
        type="button"
        className="flex w-full min-w-0 items-center gap-2.5 px-3 py-1.5 text-start hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
        onClick={() => onOpen(item.id)}
      >
        <ActivityIconBadge category={item.category} />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-medium">{action(item.actionId)}</span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
            <span>{t(item.category)}</span>
            <span>·</span>
            <time dateTime={item.occurredAt}>{time}</time>
            {resource(item) && (
              <>
                <span>·</span>
                <span>{resource(item)}</span>
              </>
            )}
            {item.source === "ai" && tokens !== null && (
              <>
                <span>·</span>
                <span>
                  {item.inputTokens !== null && item.outputTokens !== null
                    ? t("tokenCount", { value: number.format(tokens) })
                    : `${number.format(tokens)} ${t(item.outputTokens === null ? "inputTokens" : "outputTokens")}`}
                </span>
              </>
            )}
          </span>
        </span>
        <Badge variant={variants[item.outcome]} className="shrink-0">
          {t(item.outcome)}
        </Badge>
        <ChevronRightIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground rtl:rotate-180"
        />
      </button>
    </li>
  );
}
export function ActivityFeedRows({
  items,
  locale,
  onOpen,
}: {
  items: readonly FeedItem[];
  locale: string;
  onOpen: (id: string) => void;
}) {
  const date = deviceDateTimeFormatter(locale, { dateStyle: "long" });
  const groups = new Map<string, FeedItem[]>();
  for (const item of items) {
    const key = date.format(new Date(item.occurredAt));
    const rows = groups.get(key) ?? [];
    rows.push(item);
    groups.set(key, rows);
  }
  return (
    <div className="min-w-0">
      {[...groups].map(([key, rows]) => (
        <section key={key}>
          <h3 className="sticky top-0 z-10 bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground border-b">
            {key}
          </h3>
          <ul>
            {rows.map((item) => (
              <ActivityFeedRow key={item.id} item={item} locale={locale} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
export function ActivityFeedDetails({
  item,
  locale,
  ownerName,
}: {
  item: FeedItem;
  locale: string;
  ownerName?: string | undefined;
}) {
  const { t, action, resource } = useFeedLabels(locale);
  const number = deviceNumberFormatter(locale);
  const stamp = deviceDateTimeFormatter(locale, { dateStyle: "long", timeStyle: "long" }).format(
    new Date(item.occurredAt),
  );
  const n = (value: number | null) => (value === null ? t("notRecorded") : number.format(value));
  const ownerLabel = ownerName?.trim() ? `${ownerName} · ${t("owner")}` : t("owner");
  const entries: [string, string][] = [
    [
      t("actor"),
      item.actor === "ai" ? t("aiActor") : item.actor === "mcp" ? t("mcpActor") : ownerLabel,
    ],
    [t("time"), stamp],
    [t("source"), t(item.source === "ai" ? "aiSource" : "audit")],
    [t("affectedResource"), resource(item) ?? t("notRecorded")],
    [t("change"), item.preference ? (resource(item) ?? t("notRecorded")) : t("notRecorded")],
    [t("affected"), n(item.affectedCount)],
  ];
  if (item.tool) entries.push([t("mcpTool"), item.tool]);
  if (item.source === "ai")
    entries.push(
      [t("provider"), item.provider ?? t("notRecorded")],
      [t("model"), item.model ?? t("notRecorded")],
      [t("inputTokens"), n(item.inputTokens)],
      [t("outputTokens"), n(item.outputTokens)],
      [
        t("duration"),
        item.elapsedMs === null
          ? t("notRecorded")
          : t("milliseconds", { value: number.format(item.elapsedMs) }),
      ],
    );
  const report = useTranslations("AuthActivity");
  return (
    <section className="min-w-0 grid gap-3">
      <header className="flex items-center gap-3 min-w-0">
        <ActivityIconBadge category={item.category} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-sm break-words">{action(item.actionId)}</h3>
          <p className="text-xs text-muted-foreground">{t(item.category)}</p>
        </div>
        <Badge variant={variants[item.outcome]}>{t(item.outcome)}</Badge>
      </header>
      {item.actionId === "report.preferencechange" && (
        <p className="text-xs text-muted-foreground">{report("browserReported")}</p>
      )}
      {item.category === "mcp" && <p className="text-xs text-muted-foreground">{t("mcpScope")}</p>}
      <dl className="divide-y text-sm">
        {entries.map(([key, value]) => (
          <div
            key={key}
            className="grid min-w-0 gap-1 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <dt className="text-muted-foreground">{key}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function ActivityFeedDetailContent({
  locale,
  ownerId,
  activityId,
  ownerName,
}: {
  locale: string;
  ownerId: string;
  activityId: string;
  ownerName?: string | undefined;
}) {
  const t = useTranslations("AuthActivityFeed");
  const q = useActivityFeedGet(authScope(locale as SupportedLocale, ownerId), {
    params: { id: activityId },
    query: {},
    body: {},
  });
  let state: "loading" | "error" | "data" | "empty" = "empty";
  if (q.isPending) state = "loading";
  else if (q.isError) state = "error";
  else if (q.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {q.data && <ActivityFeedDetails item={q.data} locale={locale} ownerName={ownerName} />}
      {q.isError && (
        <Button size="sm" variant="outline" onClick={() => void q.refetch()}>
          {t("retry")}
        </Button>
      )}
    </ShellSectionState>
  );
}
function ActivityListState({
  items,
  pending,
  error,
  locale,
  onRetry,
  onOpen,
}: {
  items: readonly FeedItem[] | undefined;
  pending: boolean;
  error: boolean;
  locale: string;
  onRetry: () => void;
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("AuthActivityFeed");
  if (pending) return <ShellSectionState state="loading" />;
  if (error)
    return (
      <div className="grid gap-2 p-3 text-sm">
        <p role="alert">{t("error")}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      </div>
    );
  if (!items) return null;
  if (!items.length)
    return <ShellPageEmptyState title={t("noActivity")} description={t("noActivityDescription")} />;
  return <ActivityFeedRows items={items} locale={locale} onOpen={onOpen} />;
}

export function ActivityFeedContent({
  locale,
  ownerId,
  onOpen,
}: {
  locale: string;
  ownerId: string;
  onOpen: (id: string) => void;
}) {
  const { t, action } = useFeedLabels(locale);
  const pagingLabels = useTranslations("Web.importHistory");
  const [category, setCategory] = useState<FeedCategory | undefined>();
  const [actionId, setActionId] = useState<string | undefined>();
  const [outcome, setOutcome] = useState<FeedOutcome | undefined>();
  const [day, setDay] = useState<string | undefined>();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftDay, setDraftDay] = useState("");
  const [page, setPage] = useState<PaginationState>({ pageIndex: 0, pageSize: 25 });
  const scope = authScope(locale as SupportedLocale, ownerId);
  const facets = useMemo(
    () => ({
      ...(category ? { category } : {}),
      ...(actionId ? { actionId } : {}),
      ...(outcome ? { outcome } : {}),
    }),
    [category, actionId, outcome],
  );
  const stats = useActivityFeedStats(scope, { query: facets, params: {}, body: {} });
  const q = useActivityFeedList(scope, {
    query: {
      ...facets,
      limit: page.pageSize,
      offset: page.pageIndex * page.pageSize,
      ...(day ? { from: `${day}T00:00:00.000Z`, to: `${day}T23:59:59.999Z` } : {}),
    },
    params: {},
    body: {},
  });
  const resetPage = () => setPage((prev) => ({ ...prev, pageIndex: 0 }));
  const filterAction = (value: string) => {
    setActionId(value || undefined);
    resetPage();
  };
  const filterOutcome = (value: string) => {
    const parsed = feedOutcome.safeParse(value);
    setOutcome(parsed.success ? parsed.data : undefined);
    resetPage();
  };
  const selectDay = (value?: string) => {
    setDay(value);
    setDraftDay(value ?? "");
    resetPage();
  };
  const openFilters = (open: boolean) => {
    if (open) setDraftDay(day ?? "");
    setFiltersOpen(open);
  };
  const updateDraftDay = (value: string) => {
    setDraftDay(value);
    if (!value || z.iso.date().safeParse(value).success) selectDay(value || undefined);
  };
  const filterCategory = (value?: FeedCategory) => {
    setCategory(value);
    if (actionId && !feedActionIds(value).includes(actionId)) setActionId(undefined);
    resetPage();
  };
  const clear = () => {
    setActionId(undefined);
    setOutcome(undefined);
    setDay(undefined);
    setDraftDay("");
    resetPage();
  };
  const number = deviceNumberFormatter(locale);
  const counts = q.data?.counts;
  const allCount = counts ? Object.values(counts).reduce((sum, x) => sum + x, 0) : undefined;
  const actions = feedActionIds(category).map((id) => ({ value: id, label: action(id) }));
  const outcomes = feedOutcome.options.map((value) => ({ value, label: t(value) }));
  const active = [
    ...(actionId
      ? [
          {
            id: "action",
            label: t("action"),
            value: action(actionId),
            removeLabel: t("remove", { label: t("action") }),
            onRemove: () => filterAction(""),
          },
        ]
      : []),
    ...(outcome
      ? [
          {
            id: "outcome",
            label: t("outcome"),
            value: t(outcome),
            removeLabel: t("remove", { label: t("outcome") }),
            onRemove: () => filterOutcome(""),
          },
        ]
      : []),
    ...(day
      ? [
          {
            id: "day",
            label: t("date"),
            value: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
              new Date(`${day}T00:00:00.000Z`),
            ),
            removeLabel: t("remove", { label: t("date") }),
            onRemove: () => selectDay(),
          },
        ]
      : []),
  ];
  return (
    <div className="grid min-w-0 gap-2">
      <details open className="min-w-0 group">
        <summary className="cursor-pointer flex items-center justify-between gap-2 text-sm font-medium list-none py-1 focus-visible:outline-2 focus-visible:outline-ring">
          <span className="min-w-0 flex-1">{t("year")}</span>
          {stats.data && (
            <span className="text-xs font-normal tabular-nums text-muted-foreground">
              {number.format(stats.data.totalCount)}
            </span>
          )}
          <ChevronDownIcon aria-hidden className="size-3.5 shrink-0 group-open:rotate-180" />
        </summary>
        {stats.data ? (
          <PersonalActivityHeatmap
            data={stats.data}
            locale={locale}
            selectedDate={day}
            onDateChange={selectDay}
            maxDays={365}
            compact
          />
        ) : (
          <div className="py-3 text-xs text-muted-foreground">
            {stats.isError ? t("heatmapUnavailable") : t("loading")}
          </div>
        )}
      </details>
      <ShellKit.List.Root
        aria-label={t("category")}
        className="h-[min(44dvh,28rem)] min-h-72 bg-background max-sm:h-[min(58dvh,32rem)]"
      >
        <ShellKit.List.Toolbar>
          <fieldset className="flex min-w-0 overflow-x-auto gap-0.5 px-2 py-1 border-b border-border/60">
            <legend className="sr-only">{t("category")}</legend>
            {([undefined, ...feedCategoryIds] as const).map((id) => (
              <Button
                key={id ?? "all"}
                type="button"
                size="sm"
                variant={category === id ? "secondary" : "ghost"}
                aria-pressed={category === id}
                className="shrink-0"
                onClick={() => filterCategory(id)}
              >
                {t(id ?? "all")}{" "}
                {(id ? counts?.[id] : allCount) !== undefined && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {number.format((id ? counts?.[id] : allCount) ?? 0)}
                  </span>
                )}
              </Button>
            ))}
          </fieldset>
          <FilterKit.Toolbar
            label={t("activeFilters")}
            onSubmit={(e) => e.preventDefault()}
            active={
              <FilterKit.Active
                label={t("activeFilters")}
                items={active}
                clearLabel={t("reset")}
                onClear={clear}
              />
            }
            filter={
              <FilterKit.Popover
                label={pagingLabels("filters")}
                open={filtersOpen}
                activeCount={active.length}
                onOpenChange={openFilters}
              >
                <FieldKit className="gap-3">
                  <FilterKit.MenuSelect
                    compact
                    label={t("action")}
                    placeholder={t("allActions")}
                    value={actionId ?? null}
                    options={actions}
                    onValueChange={(value) => filterAction(value ?? "")}
                  />
                  <FilterKit.MenuSelect
                    compact
                    label={t("outcome")}
                    placeholder={t("allOutcomes")}
                    value={outcome ?? null}
                    options={outcomes}
                    onValueChange={(value) => filterOutcome(value ?? "")}
                  />
                  <TextField
                    label={`${t("date")} (UTC)`}
                    placeholder="YYYY-MM-DD"
                    value={draftDay}
                    inputMode="numeric"
                    maxLength={10}
                    error={
                      draftDay && !z.iso.date().safeParse(draftDay).success
                        ? pagingLabels("invalidDate")
                        : undefined
                    }
                    onValueChange={updateDraftDay}
                  />
                </FieldKit>
              </FilterKit.Popover>
            }
            actions={
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={t("refresh")}
                title={t("refresh")}
                disabled={q.isFetching || stats.isFetching}
                onClick={() => {
                  void q.refetch();
                  void stats.refetch();
                }}
              >
                <RefreshCwIcon aria-hidden className="size-3.5" />
              </Button>
            }
          >
            {null}
          </FilterKit.Toolbar>
          {category === "mcp" && (
            <p className="px-3 pb-2 text-xs text-muted-foreground">{t("mcpScope")}</p>
          )}
        </ShellKit.List.Toolbar>
        <ShellKit.List.Content aria-busy={q.isPending || undefined}>
          <ActivityListState
            items={q.data?.items}
            pending={q.isPending}
            error={q.isError}
            locale={locale}
            onRetry={() => void q.refetch()}
            onOpen={onOpen}
          />
        </ShellKit.List.Content>
        <ShellKit.List.Footer>
          <PaginationKit
            key={`${page.pageIndex}:${page.pageSize}`}
            state={page}
            result={{ totalCount: q.data?.total }}
            onChange={setPage}
            disabled={q.isPending || q.isError || q.isFetching}
            labels={{
              first: pagingLabels("first"),
              previous: pagingLabels("previous"),
              next: pagingLabels("next"),
              last: pagingLabels("last"),
              page: pagingLabels("page"),
              pageSize: pagingLabels("pageSize"),
              go: pagingLabels("go"),
              pageCount: (total) => pagingLabels("pageCount", { total }),
              range: (start, end, total) => pagingLabels("pageRange", { start, end, total }),
              unknown: pagingLabels("pageUnknown"),
            }}
          />
        </ShellKit.List.Footer>
      </ShellKit.List.Root>
    </div>
  );
}
