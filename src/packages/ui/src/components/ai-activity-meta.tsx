"use client";

import { Info } from "lucide-react";
import { useState } from "react";

import { cn } from "../lib/utils.js";
import { Popover, PopoverPopup, PopoverTrigger } from "./popover.js";

export type AiActivityMetaRow = {
  provider: string;
  model: string;
  operation: string;
  module: string;
  calls: number;
  inputTokens: number | null;
  outputTokens: number | null;
  embeddingTokens: number | null;
};

export type AiActivityMetaLabels = {
  title: string;
  provider: string;
  model: string;
  purpose: string;
  module: string;
  requests: string;
  input: string;
  output: string;
  embedding: string;
  notReported: string;
  recordedTokens: string;
};

const defaultLabels: AiActivityMetaLabels = {
  title: "AI activity",
  provider: "Provider",
  model: "Model",
  purpose: "Purpose",
  module: "Module",
  requests: "Requests",
  input: "Input tokens",
  output: "Output tokens",
  embedding: "Embedding tokens",
  notReported: "Not reported",
  recordedTokens: "recorded tokens",
};

function providerName(provider: string) {
  if (provider === "ollama") return "Ollama";
  if (provider === "google") return "Google Gemini";
  if (provider === "gateway") return "Vercel AI Gateway";
  return provider;
}

function operationName(operation: string) {
  const names: Record<string, string> = {
    document_processing: "Document processing",
    "document.classification": "Classification",
    "document.summary": "Summarization",
    embedding: "Embedding",
    "embedding.index": "Index embeddings",
    search: "Search",
    "embedding.search": "Search embeddings",
    summarization: "Summarization",
    chat: "Chat",
  };
  return names[operation] ?? operation;
}

/** Contextual metadata for recorded AI calls only. Missing token measurements are never invented. */
export function AiActivityMeta({
  rows,
  labels: overrides,
  locale,
  purposeLabel = operationName,
  moduleLabel = (key) => key,
  className,
}: {
  rows: readonly AiActivityMetaRow[];
  labels?: Partial<AiActivityMetaLabels> | undefined;
  locale?: string | undefined;
  purposeLabel?: ((key: string) => string) | undefined;
  moduleLabel?: ((key: string) => string) | undefined;
  className?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  if (rows.length === 0) return null;
  const labels = { ...defaultLabels, ...overrides };
  const number = new Intl.NumberFormat(locale);
  const tokens = rows
    .flatMap((row) => [row.inputTokens, row.outputTokens, row.embeddingTokens])
    .filter((value): value is number => value !== null);
  const tokenLabel = tokens.length
    ? `${number.format(tokens.reduce((sum, value) => sum + value, 0))} ${labels.recordedTokens}`
    : labels.notReported;
  return (
    <section
      data-slot="ai-activity-meta"
      aria-label={labels.title}
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-1.5 text-[11px] leading-none text-muted-foreground",
        className,
      )}
    >
      <span className="font-medium">{labels.title}</span>
      <span aria-hidden="true">·</span>
      <span className="whitespace-nowrap tabular-nums">{tokenLabel}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          type="button"
          aria-label={labels.title}
          openOnHover
          delay={150}
          closeDelay={150}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) setOpen(true);
          }}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info aria-hidden="true" className="size-3.5" />
        </PopoverTrigger>
        <PopoverPopup
          initialFocus={false}
          finalFocus={false}
          align="end"
          side="top"
          className="w-80 max-w-[calc(100vw-2rem)] text-start text-[11px] leading-snug"
        >
          <p className="mb-2 text-xs font-medium">{labels.title}</p>
          <ul className="grid min-w-0 gap-2 divide-y text-muted-foreground">
            {rows.map((row) => {
              const metrics = [
                [labels.requests, row.calls],
                [labels.input, row.inputTokens],
                [labels.output, row.outputTokens],
                [labels.embedding, row.embeddingTokens],
              ] as const;
              return (
                <li
                  key={JSON.stringify([row.provider, row.model, row.operation, row.module])}
                  className="grid min-w-0 gap-0.5 pb-2 last:pb-0"
                >
                  <p className="min-w-0 wrap-break-word font-medium text-foreground">
                    <span className="sr-only">{labels.provider}: </span>
                    {providerName(row.provider)}
                    <span aria-hidden="true" className="text-muted-foreground">
                      {" · "}
                    </span>
                    <span className="sr-only">{labels.model}: </span>
                    {row.model}
                  </p>
                  <p className="min-w-0 wrap-break-word">
                    <span className="sr-only">{labels.purpose}: </span>
                    {purposeLabel(row.operation)}
                    <span aria-hidden="true">{" · "}</span>
                    {labels.module}: {moduleLabel(row.module)}
                  </p>
                  <dl className="flex min-w-0 flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
                    {metrics.map(([label, value]) => (
                      <div key={label} className="flex min-w-0 flex-wrap items-baseline gap-x-1">
                        <dt>{label}:</dt>
                        <dd className={value === null ? undefined : "font-medium text-foreground"}>
                          {value === null ? labels.notReported : number.format(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ul>
        </PopoverPopup>
      </Popover>
    </section>
  );
}
