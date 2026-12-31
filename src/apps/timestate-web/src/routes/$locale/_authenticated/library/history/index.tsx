import type { ColumnDef, ColumnFiltersState } from "@tanstack/react-table";
import type { SupportedLocale } from "@timestate/feature-intl";

import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { z } from "zod";

import { datePlugin, FieldKit, menuSelectPlugin } from "@timestate/feature-field-kit";
import { ShellKit, useUiActionBinding } from "@timestate/feature-shell-kit";
import { importList } from "@timestate/module-upload/client";
import { type ImportBatch, ImportHistoryList } from "@timestate/module-upload/components";
import { urlRegistry } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

import { authScope } from "@/lib/auth-query";
import { HistoryDetailContent, HistoryDetailSheet } from "@/lib/import-history-detail";
import { useImportHistoryLabels } from "@/lib/import-history-labels";
import { historyRefetchInterval } from "@/lib/import-history-sync";
import { FilterKit, PaginationKit, toOffsetLimit, useFilterKit } from "@/lib/listing-kits";
import { useServerListing } from "@/lib/listing-state";
import { usePagePresentation } from "@/lib/page-presentation";

const statuses = [
  "pending",
  "waiting_processing",
  "running",
  "completed",
  "partial",
  "failed",
  "blocked",
  "needs_password",
  "canceled",
] as const;
const searchSchema = z
  .object({
    batchId: z.uuid().optional().catch(undefined),
    offset: z.coerce.number().int().min(0).max(1000000).optional().catch(undefined),
    limit: z.coerce
      .number()
      .int()
      .refine((n) => n === 10 || n === 25)
      .optional()
      .catch(undefined),
    q: z.string().trim().min(1).max(200).optional().catch(undefined),
    status: z.enum(statuses).optional().catch(undefined),
    createdFrom: z.iso.date().optional().catch(undefined),
    createdTo: z.iso.date().optional().catch(undefined),
  })
  .transform((v) =>
    v.createdFrom && v.createdTo && v.createdFrom > v.createdTo
      ? { ...v, createdFrom: undefined, createdTo: undefined }
      : v,
  );
type Search = z.infer<typeof searchSchema>;
type HistoryFilters = Pick<Search, "q" | "status" | "createdFrom" | "createdTo">;
const filterKeys = ["q", "status", "createdFrom", "createdTo"] as const;
const rowsEmpty: ImportBatch[] = [];
const historyColumns: ColumnDef<ImportBatch>[] = [
  { id: "q", accessorFn: (row) => row.items.map((item) => item.fileName).join(" ") },
  { accessorKey: "status" },
  { id: "createdFrom", accessorFn: (row) => row.createdAt },
  { id: "createdTo", accessorFn: (row) => row.createdAt },
];
export function historyColumnFilters(filter: HistoryFilters): ColumnFiltersState {
  return filterKeys.flatMap((id) => (filter[id] ? [{ id, value: filter[id] }] : []));
}
export function historyFilterSearch(filters: ColumnFiltersState): HistoryFilters {
  const values = Object.fromEntries(
    filters.filter((f) => filterKeys.some((key) => key === f.id)).map((f) => [f.id, f.value]),
  );
  const result = searchSchema.parse(values);
  return {
    q: result.q,
    status: result.status,
    createdFrom: result.createdFrom,
    createdTo: result.createdTo,
  };
}

export const Route = createFileRoute("/$locale/_authenticated/library/history/")({
  validateSearch: searchSchema,
  component: ImportHistoryPage,
});
const advancedFields = ["status", "createdFrom", "createdTo"] as const;
type AdvancedField = (typeof advancedFields)[number];
const DateField = datePlugin.Component;
const MenuSelect = menuSelectPlugin.Component;

export function HistoryToolbar({
  search,
  onApply,
  onRefresh,
  refreshing,
}: {
  search: Search;
  onApply: (filters: HistoryFilters) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const t = useTranslations("Web.importHistory");
  const f = useFilterKit({
    defaultValues: {
      q: search.q ?? "",
      status: search.status ?? "",
      createdFrom: search.createdFrom ?? "",
      createdTo: search.createdTo ?? "",
    },
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [field, setField] = useState<AdvancedField | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const filterLabels = {
    q: t("searchFiles"),
    status: t("filterStatus"),
    createdFrom: t("createdFrom"),
    createdTo: t("createdTo"),
  };
  const operators = {
    q: t("opContains"),
    status: t("opIs"),
    createdFrom: t("opOnAfter"),
    createdTo: t("opOnBefore"),
  };
  const committed: HistoryFilters = {
    q: search.q,
    status: search.status,
    createdFrom: search.createdFrom,
    createdTo: search.createdTo,
  };
  function edit(next: AdvancedField | null) {
    f.setValues({
      status: search.status ?? "",
      createdFrom: search.createdFrom ?? "",
      createdTo: search.createdTo ?? "",
    });
    setField(next);
    setFiltersOpen(true);
  }
  const active = filterKeys.flatMap((id) => {
    const value = search[id];
    if (!value) return [];
    const label = filterLabels[id];
    return [
      {
        id,
        label,
        value: id === "status" ? t(`status.${value}`) : value,
        operator: operators[id],
        editLabel: t("editFilter", { label }),
        removeLabel: t("removeFilter", { label }),
        onEdit: () => {
          if (id === "q") {
            input.current?.focus();
            input.current?.select();
          } else edit(id);
        },
        onRemove: () => onApply({ ...committed, [id]: undefined }),
      },
    ];
  });
  const from = f.values.createdFrom,
    to = f.values.createdTo;
  const invalidDate =
    field === "createdFrom"
      ? Boolean(datePlugin.validate(from, {}) || (from && to && from > to))
      : field === "createdTo"
        ? Boolean(datePlugin.validate(to, {}) || (from && to && from > to))
        : false;
  const clear = () =>
    onApply({ q: undefined, status: undefined, createdFrom: undefined, createdTo: undefined });
  function applyField() {
    if (!field || invalidDate) return;
    if (field === "status")
      onApply({ ...committed, status: z.enum(statuses).safeParse(f.values.status).data });
    else onApply({ ...committed, [field]: f.values[field] || undefined });
    setFiltersOpen(false);
  }
  return (
    <FilterKit.Toolbar
      active={
        <FilterKit.Active
          items={active}
          label={t("activeFilters")}
          onClear={clear}
          clearLabel={t("clearFilters")}
        />
      }
      label={t("filters")}
      onSubmit={(event) => {
        event.preventDefault();
        onApply({ ...committed, q: f.values.q.trim() || undefined });
      }}
      filter={
        <FilterKit.Popover
          label={t("addFilter")}
          open={filtersOpen}
          activeCount={active.filter((x) => x.id !== "q").length}
          onOpenChange={(open) => {
            if (open) edit(null);
            else setFiltersOpen(false);
          }}
        >
          <FieldKit className="gap-3">
            <MenuSelect
              compact
              label={t("filterField")}
              placeholder={t("chooseFilter")}
              value={field}
              options={advancedFields.map((value) => ({ value, label: filterLabels[value] }))}
              onValueChange={(value) => {
                const next = advancedFields.find((key) => key === value) ?? null;
                setField(next);
                f.setValues({
                  status: search.status ?? "",
                  createdFrom: search.createdFrom ?? "",
                  createdTo: search.createdTo ?? "",
                });
              }}
            />
            {field === "status" && (
              <MenuSelect
                compact
                label={filterLabels.status}
                options={statuses.map((status) => ({
                  value: status,
                  label: t(`status.${status}`),
                }))}
                placeholder={t("allStatuses")}
                value={f.values.status || null}
                onValueChange={(v) => f.setValue("status", v ?? "")}
              />
            )}
            {(field === "createdFrom" || field === "createdTo") && (
              <DateField
                {...f.bind(field)}
                label={filterLabels[field]}
                error={invalidDate ? t("invalidDate") : undefined}
              />
            )}
          </FieldKit>
          {field && (
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setFiltersOpen(false)}>
                {t("cancelFilter")}
              </Button>
              <Button type="button" size="sm" disabled={invalidDate} onClick={applyField}>
                {t("applyFilters")}
              </Button>
            </div>
          )}
        </FilterKit.Popover>
      }
      actions={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 sm:size-7"
          aria-label={t("refresh")}
          title={t("refresh")}
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            aria-hidden
            className={refreshing ? "size-4 motion-safe:animate-spin" : "size-4"}
          />
        </Button>
      }
    >
      <FilterKit.Search
        {...f.bind("q")}
        ref={input}
        hideLabel
        label={t("searchFiles")}
        placeholder={t("searchFiles")}
        submitLabel={t("applyFilters")}
        maxLength={200}
        className="min-w-0 flex-1"
      />
    </FilterKit.Toolbar>
  );
}

function ImportHistoryPage() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext(),
    search = Route.useSearch();
  const navigate = useNavigate(),
    router = useRouter(),
    labels = useImportHistoryLabels(),
    t = useTranslations("Web.importHistory");
  const origin = useRef<HTMLButtonElement | null>(null);
  const [retainedId, setRetainedId] = useState(search.batchId);
  const detailId = search.batchId ?? retainedId;
  const openedFromList = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (search.batchId) setRetainedId(search.batchId);
    else openedFromList.current = undefined;
  }, [search.batchId]);
  const clearSheet = () =>
    navigate({
      to: urlRegistry.web.history.path,
      params: { locale },
      search: { ...search, batchId: undefined },
      replace: true,
      resetScroll: false,
    });
  const closeSheet = () => {
    if (openedFromList.current === search.batchId && search.batchId) {
      openedFromList.current = undefined;
      router.history.back();
    } else void clearSheet();
  };
  const state = {
    pageSize: search.limit ?? 25,
    pageIndex: Math.floor((search.offset ?? 0) / (search.limit ?? 25)),
  };
  const { offset, limit } = toOffsetLimit(state);
  const scope = authScope(locale as SupportedLocale, session.id);
  const filter = {
    q: search.q,
    status: search.status,
    createdFrom: search.createdFrom,
    createdTo: search.createdTo,
  };
  const query = useQuery({
    ...importList.query(scope, { query: { offset, limit, ...filter }, params: {}, body: {} }),
    refetchInterval: (query) =>
      historyRefetchInterval(query.state.data?.items, query.state.status === "error"),
    refetchIntervalInBackground: false,
  });
  const refresh = useUiActionBinding({
    id: "ui.history.refresh",
    label: t("refresh"),
    scope: "route",
    exposure: "searchable",
    canRun: () =>
      query.isFetching ? { enabled: false, reason: labels.loading } : { enabled: true },
    run: async () => {
      await query.refetch({ throwOnError: true });
    },
  });
  const change = (next: Search) =>
    void navigate({ to: urlRegistry.web.history.path, params: { locale }, search: next });
  const listing = useServerListing({
    data: query.data?.items ?? rowsEmpty,
    columns: historyColumns,
    getRowId: (row) => row.id,
    ...(query.data && !query.isError ? { total: query.data.total } : {}),
    pagination: {
      state,
      onChange: (next) => {
        if (next.pageSize === 10 || next.pageSize === 25)
          change({ ...search, offset: next.pageIndex * next.pageSize, limit: next.pageSize });
      },
    },
    filters: {
      state: historyColumnFilters(filter),
      onChange: (next) => change({ ...search, ...historyFilterSearch(next), offset: 0 }),
    },
  });
  const page = usePagePresentation("web.history");
  return (
    <>
      <ShellKit.List.Root aria-label={page.title}>
        <ShellKit.List.Toolbar>
          <HistoryToolbar
            key={JSON.stringify(filter)}
            search={search}
            onApply={(next) => listing.setColumnFilters(historyColumnFilters(next))}
            onRefresh={() => {
              void refresh().catch(() => undefined);
            }}
            refreshing={query.isFetching}
          />
        </ShellKit.List.Toolbar>
        <ShellKit.List.Content aria-busy={query.isPending || undefined}>
          <ImportHistoryList
            batches={listing.getRowModel().rows.map((row) => row.original)}
            total={query.data?.total ?? 0}
            offset={offset}
            limit={limit}
            loading={query.isPending}
            error={query.isError}
            labels={labels}
            onRetry={() => {
              void refresh().catch(() => undefined);
            }}
            onOpen={(batchId, trigger) => {
              const parsed = z.uuid().safeParse(batchId);
              if (!parsed.success || search.batchId) return;
              origin.current = trigger;
              openedFromList.current = batchId;
              void navigate({
                to: urlRegistry.web.history.path,
                params: { locale },
                search: { ...search, batchId },
                resetScroll: false,
              });
            }}
            onPage={(next) => listing.setPageIndex(Math.floor(next / limit))}
            showPagination={false}
          />
        </ShellKit.List.Content>
        <ShellKit.List.Footer>
          <PaginationKit
            key={`${state.pageIndex}:${state.pageSize}`}
            state={listing.getState().pagination}
            result={{ totalCount: query.isError ? undefined : query.data?.total }}
            labels={{
              first: t("first"),
              previous: labels.previous,
              next: labels.next,
              last: t("last"),
              page: t("page"),
              pageSize: t("pageSize"),
              go: t("go"),
              pageCount: (total) => t("pageCount", { total }),
              unknown: t("pageUnknown"),
              range: (start, end, total) => t("pageRange", { start, end, total }),
            }}
            disabled={query.isPending || query.isFetching || query.isError}
            onChange={(next) => listing.setPagination(next)}
          />
        </ShellKit.List.Footer>
      </ShellKit.List.Root>
      <HistoryDetailSheet
        open={Boolean(search.batchId)}
        onClose={closeSheet}
        finalFocus={() =>
          origin.current?.isConnected
            ? origin.current
            : (document.querySelector<HTMLInputElement>('[data-slot="filter-kit-toolbar"] input') ??
              false)
        }
        direction={locale === "ur-IN" ? "rtl" : "ltr"}
        title={t("detailTitle")}
        description={t("detailDescription")}
        closeLabel={t("detailClose")}
      >
        {detailId && (
          <HistoryDetailContent
            key={detailId}
            locale={locale as SupportedLocale}
            actorId={session.id}
            uploadId={detailId}
            active={Boolean(search.batchId)}
            canWrite={session.roles.includes("user") || session.roles.includes("admin")}
            embedded
            onBack={closeSheet}
            onWorkflowHandoff={async () => {
              openedFromList.current = undefined;
              await clearSheet();
            }}
          />
        )}
      </HistoryDetailSheet>
    </>
  );
}
