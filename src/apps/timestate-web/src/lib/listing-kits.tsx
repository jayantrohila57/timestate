import type { FormEvent, ReactNode } from "react";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ListFilter,
  Search,
  X,
} from "lucide-react";

import {
  FieldKit,
  menuSelectPlugin,
  type TextFieldProps,
  textPlugin,
  useFieldKit,
} from "@timestate/feature-field-kit";
import { ShellKit } from "@timestate/feature-shell-kit";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Popover,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@timestate/packages-ui/components/popover";

export const useFilterKit = useFieldKit;
function FilterToolbar({
  label,
  children,
  actions,
  onReset,
  resetLabel,
  resetDisabled,
  onSubmit,
  active,
  filter,
}: {
  label: string;
  children: ReactNode;
  actions?: ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  resetDisabled?: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  active?: ReactNode;
  filter?: ReactNode;
}) {
  return (
    <form
      onSubmit={onSubmit}
      data-slot="filter-kit-toolbar"
      className="min-w-0 px-3 py-1.5 [&_[data-slot=button]]:h-7 [&_[data-slot=input-control]]:h-7 [&_[data-slot=input]]:h-full [&_[data-slot=input]]:text-xs [&_select]:h-7"
    >
      <fieldset className="flex min-w-0 flex-wrap items-end gap-2 border-0 p-0">
        <legend className="sr-only">{label}</legend>
        <FieldKit
          className={
            filter
              ? "min-w-0 flex-1 flex-row flex-wrap items-end gap-2 sm:max-w-80"
              : "min-w-0 flex-1 flex-row flex-wrap items-end gap-2"
          }
        >
          {children}
        </FieldKit>
        {filter && <div className="shrink-0">{filter}</div>}
        <div className="ms-auto flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          {actions}
          {onReset && (
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={onReset}
              disabled={resetDisabled}
            >
              {resetLabel}
            </Button>
          )}
        </div>
      </fieldset>
      {active}
    </form>
  );
}
const MenuSelectField = menuSelectPlugin.Component;
const TextField = textPlugin.Component;
function FilterSearch({
  submitLabel,
  ...props
}: Omit<TextFieldProps, "type"> & { submitLabel?: string }) {
  return (
    <TextField
      {...props}
      type="search"
      {...(submitLabel
        ? {
            endAdornment: (
              <Button
                size="icon-xs"
                variant="ghost"
                type="submit"
                aria-label={submitLabel}
                title={submitLabel}
                className="size-6! sm:size-6!"
              >
                <Search aria-hidden className="size-4" />
              </Button>
            ),
          }
        : {})}
    />
  );
}
/** Toolbar shows one compact control; domain filters remain caller-owned drafts. */
export function FilterPopover({
  label,
  open,
  onOpenChange,
  activeCount = 0,
  children,
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount?: number;
  children: ReactNode;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 px-2 text-xs sm:h-7"
            aria-label={label}
            title={label}
          >
            <ListFilter aria-hidden className="size-4" />
            <span className="hidden sm:inline">{label}</span>
            {activeCount > 0 && (
              <span className="text-xs tabular-nums text-muted-foreground">{activeCount}</span>
            )}
          </Button>
        }
      />
      <PopoverPopup
        align="start"
        className="w-[min(19rem,calc(100vw-1rem))] [&_[data-slot=popover-viewport]]:p-3 [&_[data-slot=button]]:h-7 [&_[data-slot=input-control]]:h-7 [&_[data-slot=input]]:h-full [&_[data-slot=input]]:text-xs"
      >
        <PopoverTitle className="mb-3 text-sm">{label}</PopoverTitle>
        {children}
      </PopoverPopup>
    </Popover>
  );
}
type ActiveFilter = {
  id: string;
  label: string;
  value: string;
  removeLabel: string;
  onRemove: () => void;
  operator?: string;
  onEdit?: () => void;
  editLabel?: string;
};
export function ActiveFilters({
  items,
  label,
  clearLabel,
  onClear,
}: {
  items: readonly ActiveFilter[];
  label: string;
  clearLabel?: string;
  onClear?: () => void;
}) {
  if (!items.length) return null;
  return (
    <fieldset
      data-slot="filter-kit-active"
      className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5 border-0 p-0"
    >
      <legend className="sr-only">{label}</legend>
      {items.map((item) => {
        const copy = (
          <span className="min-w-0 break-all">
            <span className="font-medium">{item.label}</span> {item.operator ?? ":"} {item.value}
          </span>
        );
        return item.onEdit ? (
          <span
            key={item.id}
            className="inline-flex min-h-7 max-w-full min-w-0 items-center gap-1 rounded-md bg-accent/70 px-1.5 text-xs sm:min-h-6"
          >
            <button
              type="button"
              onClick={item.onEdit}
              aria-label={item.editLabel}
              className="min-w-0 py-1 text-start hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copy}
            </button>
            <button
              type="button"
              onClick={item.onRemove}
              aria-label={item.removeLabel}
              className="grid size-6 shrink-0 place-items-center rounded hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X aria-hidden className="size-3" />
            </button>
          </span>
        ) : (
          <button
            type="button"
            key={item.id}
            onClick={item.onRemove}
            aria-label={item.removeLabel}
            className="inline-flex min-h-7 max-w-full min-w-0 items-center gap-1.5 rounded-md bg-accent/70 px-2 py-1 text-xs focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6"
          >
            {copy}
            <X aria-hidden className="size-3 shrink-0" />
          </button>
        );
      })}
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="min-h-7 px-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6"
        >
          {clearLabel}
        </button>
      )}
    </fieldset>
  );
}
export const FilterKit = {
  Toolbar: FilterToolbar,
  Search: FilterSearch,
  Select: MenuSelectField,
  MenuSelect: MenuSelectField,
  Popover: FilterPopover,
  Active: ActiveFilters,
};
export type PaginationState = { pageIndex: number; pageSize: number };
export function toOffsetLimit(state: PaginationState) {
  return { offset: state.pageIndex * state.pageSize, limit: state.pageSize };
}
export function getPaginationInfo(state: PaginationState, totalCount: number | undefined) {
  const pageCount =
    totalCount === undefined ? undefined : Math.max(1, Math.ceil(totalCount / state.pageSize));
  return {
    pageCount,
    canPrevious: state.pageIndex > 0,
    canNext: pageCount !== undefined && state.pageIndex + 1 < pageCount,
  };
}
export function PaginationKit({
  state,
  result,
  onChange,
  labels,
  disabled,
  pageSizes = [10, 25],
}: {
  state: PaginationState;
  result: { totalCount: number | undefined };
  onChange: (state: PaginationState) => void;
  labels: {
    first?: string;
    previous: string;
    next: string;
    last?: string;
    page: string;
    pageSize: string;
    go?: string;
    pageCount?: (total: number) => string;
    unknown?: string;
    range: (start: number, end: number, total: number) => string;
  };
  disabled?: boolean;
  pageSizes?: readonly number[];
}) {
  const info = getPaginationInfo(state, result.totalCount);
  const known = result.totalCount !== undefined;
  const pageDisplay =
    result.totalCount === 0
      ? 0
      : info.pageCount !== undefined && state.pageIndex < info.pageCount
        ? state.pageIndex + 1
        : "–";
  const offset = state.pageIndex * state.pageSize;
  const rangeStart = result.totalCount && offset < result.totalCount ? offset + 1 : 0;
  const rangeEnd =
    result.totalCount && offset < result.totalCount
      ? Math.min(offset + state.pageSize, result.totalCount)
      : 0;
  const page = (index: number) => onChange({ ...state, pageIndex: index });
  return (
    <nav
      aria-label={labels.page}
      data-slot="pagination-kit"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 px-3 py-1.5 min-[390px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
    >
      <span
        data-slot="pagination-range"
        className="col-start-1 row-start-1 min-w-0 text-xs text-muted-foreground"
        aria-live="polite"
      >
        {known
          ? labels.range(rangeStart, rangeEnd, result.totalCount ?? 0)
          : (labels.unknown ?? "…")}
      </span>
      <div
        data-slot="pagination-navigation"
        className="col-span-2 col-start-1 row-start-2 flex min-w-0 items-center justify-center gap-1 min-[390px]:col-span-1 min-[390px]:col-start-2 min-[390px]:row-start-1"
      >
        <Button
          size="icon"
          className="size-7 sm:size-7"
          variant="ghost"
          aria-label={labels.first ?? "First page"}
          title={labels.first ?? "First page"}
          disabled={disabled || !known || !info.canPrevious}
          onClick={() => page(0)}
        >
          <ChevronsLeft aria-hidden className="size-4 rtl:rotate-180" />
        </Button>
        <Button
          size="icon"
          className="size-7 sm:size-7"
          variant="ghost"
          aria-label={labels.previous}
          title={labels.previous}
          disabled={disabled || !known || !info.canPrevious}
          onClick={() => page(state.pageIndex - 1)}
        >
          <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
        </Button>
        <span
          className="min-w-14 shrink-0 whitespace-nowrap text-center text-xs font-medium tabular-nums"
          aria-live="polite"
        >
          <span className="sr-only">{labels.page} </span>
          {pageDisplay}{" "}
          {info.pageCount !== undefined
            ? labels.pageCount
              ? labels.pageCount(result.totalCount === 0 ? 0 : info.pageCount)
              : `/ ${result.totalCount === 0 ? 0 : info.pageCount}`
            : ""}
        </span>
        <Button
          size="icon"
          className="size-7 sm:size-7"
          variant="ghost"
          aria-label={labels.next}
          title={labels.next}
          disabled={disabled || !info.canNext}
          onClick={() => page(state.pageIndex + 1)}
        >
          <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
        </Button>
        <Button
          size="icon"
          className="size-7 sm:size-7"
          variant="ghost"
          aria-label={labels.last ?? "Last page"}
          title={labels.last ?? "Last page"}
          disabled={disabled || !info.canNext || info.pageCount === undefined}
          onClick={() => {
            if (info.pageCount !== undefined) page(info.pageCount - 1);
          }}
        >
          <ChevronsRight aria-hidden className="size-4 rtl:rotate-180" />
        </Button>
      </div>
      <div
        data-slot="pagination-size"
        className="col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-2 min-[390px]:col-start-3"
      >
        <span className="hidden text-xs text-muted-foreground md:inline">{labels.pageSize}</span>
        <FieldKit className="w-auto">
          <MenuSelectField
            compact
            label={labels.pageSize}
            hideLabel
            className="w-14"
            disabled={disabled}
            options={pageSizes.map((size) => ({ value: String(size), label: String(size) }))}
            value={String(state.pageSize)}
            onValueChange={(value) => {
              const pageSize = Number(value);
              if (pageSizes.includes(pageSize)) onChange({ pageIndex: 0, pageSize });
            }}
          />
        </FieldKit>
      </div>
    </nav>
  );
}
export function ListingKit({
  label,
  toolbar,
  pagination,
  children,
}: {
  label: string;
  toolbar?: ReactNode;
  pagination?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ShellKit.List.Root aria-label={label}>
      {toolbar && <ShellKit.List.Toolbar>{toolbar}</ShellKit.List.Toolbar>}
      <ShellKit.List.Content>{children}</ShellKit.List.Content>
      {pagination && <ShellKit.List.Footer>{pagination}</ShellKit.List.Footer>}
    </ShellKit.List.Root>
  );
}
