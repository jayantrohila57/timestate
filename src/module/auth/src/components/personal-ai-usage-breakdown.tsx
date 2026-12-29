import { ChevronDown } from "lucide-react";
import { useId } from "react";

import { deviceNumberFormatter } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";

export type AiUsageBreakdownRow = {
  provider: string;
  model: string;
  operation: string;
  module: string;
  calls: number;
  inputTokens: number | null;
  outputTokens: number | null;
  embeddingTokens: number | null;
  chargedTokens: number;
  reservedTokens: number;
  successful: number;
  failed: number;
  pending: number;
};

export type AiUsageBreakdownLabels = {
  title: string;
  empty: string;
  provider: string;
  model: string;
  purpose: string;
  module: string;
  requests: string;
  input: string;
  output: string;
  embedding: string;
  charged: string;
  reserved: string;
  successful: string;
  failed: string;
  pending: string;
  notReported: string;
};

export function providerName(provider: string) {
  if (provider === "ollama") return "Ollama";
  if (provider === "google") return "Google Gemini";
  if (provider === "gateway") return "Vercel AI Gateway";
  return provider;
}

function groupByModel(rows: readonly AiUsageBreakdownRow[], locale: string) {
  const groups = new Map<
    string,
    { provider: string; model: string; rows: AiUsageBreakdownRow[] }
  >();
  for (const row of rows) {
    const key = JSON.stringify([row.provider, row.model]);
    const existing = groups.get(key);
    if (existing) existing.rows.push(row);
    else groups.set(key, { provider: row.provider, model: row.model, rows: [row] });
  }
  const collator = new Intl.Collator(locale, { numeric: true });
  return [...groups.values()].sort(
    (a, b) =>
      collator.compare(providerName(a.provider), providerName(b.provider)) ||
      collator.compare(a.model, b.model),
  );
}

function UsagePurpose({
  row,
  labels,
  purposeLabel,
  moduleLabel,
  format,
}: {
  row: AiUsageBreakdownRow;
  labels: AiUsageBreakdownLabels;
  purposeLabel: (key: string) => string;
  moduleLabel: (key: string) => string;
  format: (value: number) => string;
}) {
  const tokenMetrics = [
    [labels.input, row.inputTokens],
    [labels.output, row.outputTokens],
    [labels.embedding, row.embeddingTokens],
    [labels.charged, row.chargedTokens],
    [labels.reserved, row.reservedTokens],
  ] as const;
  const outcomes = [
    [labels.successful, row.successful, "success"],
    [labels.failed, row.failed, "error"],
    [labels.pending, row.pending, "warning"],
  ] as const;
  return (
    <li className="grid min-w-0 gap-2 py-2">
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="grid min-w-0 gap-0.5">
          <h5 className="min-w-0 wrap-break-word font-medium text-xs">
            <span className="sr-only">{labels.purpose}: </span>
            {purposeLabel(row.operation)}
          </h5>
          <p className="text-xs text-muted-foreground wrap-break-word">
            {labels.module}: {moduleLabel(row.module)}
          </p>
        </div>
        <Badge size="sm" variant="secondary">
          {labels.requests} <span className="tabular-nums">{format(row.calls)}</span>
        </Badge>
      </div>
      <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-1.5 text-xs sm:grid-cols-3">
        {tokenMetrics.map(([label, value]) => (
          <div key={label} className="grid min-w-0 gap-0.5">
            <dt className="text-muted-foreground wrap-break-word">{label}</dt>
            <dd
              className={
                value === null
                  ? "text-muted-foreground wrap-break-word"
                  : "font-medium tabular-nums wrap-break-word"
              }
            >
              {value === null ? labels.notReported : format(value)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        {outcomes.map(([label, value, variant]) => (
          <Badge key={label} size="sm" variant={value === 0 ? "secondary" : variant}>
            {label} <span className="tabular-nums">{format(value)}</span>
          </Badge>
        ))}
      </div>
    </li>
  );
}

/** Recorded model and purpose usage only; intentionally does not estimate price or model quotas. */
export function AiUsageBreakdown({
  locale,
  rows,
  labels,
  purposeLabel,
  moduleLabel = (key) => key,
}: {
  locale: string;
  rows: readonly AiUsageBreakdownRow[];
  labels: AiUsageBreakdownLabels;
  purposeLabel: (key: string) => string;
  moduleLabel?: (key: string) => string;
}) {
  const heading = useId();
  const number = deviceNumberFormatter(locale);
  const format = (value: number) => number.format(value);
  const groups = groupByModel(rows, locale);
  return (
    <section aria-labelledby={heading} className="grid min-w-0 gap-2 border-t pt-3">
      <h3 id={heading} className="text-sm font-medium">
        {labels.title}
      </h3>
      {groups.length === 0 ? (
        <p className="text-xs text-muted-foreground">{labels.empty}</p>
      ) : (
        <ul className="min-w-0 divide-y">
          {groups.map((group) => (
            <li key={JSON.stringify([group.provider, group.model])} className="min-w-0">
              <details className="group min-w-0">
                <summary className="flex min-w-0 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  <div className="grid min-w-0 flex-1 gap-1 text-xs">
                    <span className="text-muted-foreground wrap-break-word">
                      <span className="sr-only">{labels.provider}: </span>
                      {providerName(group.provider)}
                    </span>
                    <span className="font-medium wrap-break-word">
                      <span className="sr-only">{labels.model}: </span>
                      {group.model}
                    </span>
                  </div>
                  <div className="grid shrink-0 gap-1 text-end text-xs tabular-nums">
                    <span className="font-semibold">
                      {format(group.rows.reduce((sum, row) => sum + row.chargedTokens, 0))}
                    </span>
                    <span className="text-muted-foreground">
                      {labels.requests}:{" "}
                      {format(group.rows.reduce((sum, row) => sum + row.calls, 0))}
                    </span>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  />
                </summary>
                <ul className="min-w-0 divide-y divide-border/60 border-t bg-muted/20 px-3">
                  {group.rows.map((row) => (
                    <UsagePurpose
                      key={JSON.stringify([row.module, row.operation])}
                      row={row}
                      labels={labels}
                      purposeLabel={purposeLabel}
                      moduleLabel={moduleLabel}
                      format={format}
                    />
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
