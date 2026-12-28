import type { ReactNode } from "react";

import { Button } from "./button.js";
import { Card } from "./card.js";
import { Spinner } from "./spinner.js";

type QueryResult<T> = {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
};
export function DataPanel<T>({
  title,
  description,
  query,
  actions,
  children,
}: {
  title: string;
  description?: string;
  query: QueryResult<T>;
  actions?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  return (
    <Card className="min-w-0 rounded-lg text-xs [&_a:hover]:underline [&_a:focus-visible]:underline [&_a]:underline-offset-4">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <Button
            variant="outline"
            size="sm"
            loading={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh
          </Button>
        </div>
      </header>
      <div className="min-h-64 min-w-0">
        {query.isPending && (
          <div
            className="flex min-h-64 items-center justify-center gap-2 text-muted-foreground"
            role="status"
          >
            <Spinner /> Loading…
          </div>
        )}
        {!query.isPending && query.isError && (
          <div
            className="flex min-h-64 flex-col items-center justify-center gap-2 text-muted-foreground"
            role="alert"
          >
            <strong className="text-foreground">Unable to load records</strong>
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {!(query.isPending || query.isError) && query.data !== undefined && children(query.data)}
      </div>
    </Card>
  );
}
export function DataDetails({
  entries,
}: {
  entries: readonly { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="grid grid-cols-1 divide-y px-4 sm:grid-cols-2 sm:gap-x-6">
      {entries.map(({ label, value }) => (
        <div key={label} className="min-w-0 py-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="mt-1 break-all font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function DataDate({ value }: { value: string | null | undefined }) {
  return value ? (
    <time dateTime={value}>{new Date(value).toLocaleString("en-IN")}</time>
  ) : (
    <span>—</span>
  );
}
