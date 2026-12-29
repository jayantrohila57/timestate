import { cn } from "../lib/utils.js";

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
  if (rows.length === 0) return null;
  const labels = { ...defaultLabels, ...overrides };
  const number = new Intl.NumberFormat(locale);
  return (
    <section
      data-slot="ai-activity-meta"
      aria-label={labels.title}
      className={cn("grid min-w-0 gap-1 text-[11px] leading-snug text-muted-foreground", className)}
    >
      <p className="font-medium">{labels.title}</p>
      <ul className="grid min-w-0 gap-1.5">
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
              className="grid min-w-0 gap-0.5"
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
    </section>
  );
}
