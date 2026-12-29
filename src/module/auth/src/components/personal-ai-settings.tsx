import type { AiPreferenceRecord, AiUsageRecord } from "../schema/auth.ai.schema.js";

import { ChevronDown, KeyRound, ShieldCheck } from "lucide-react";
import { type ReactNode, useId, useState } from "react";

import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { deviceNumberFormatter, getMessages } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { BarList } from "@timestate/packages-ui/components/bar-list";
import { Button } from "@timestate/packages-ui/components/button";
import { Card } from "@timestate/packages-ui/components/card";
import { QuotaAllowance } from "@timestate/packages-ui/components/quota-allowance";
import { Spinner } from "@timestate/packages-ui/components/spinner";
import { Switch } from "@timestate/packages-ui/components/switch";

import { AiUsageBreakdown, providerName } from "./personal-ai-usage-breakdown.js";

type LoadState = "loading" | "error" | "data";

export function PersonalAiPreference({
  locale,
  state,
  preference,
  pending,
  onChange,
  onProviderChange,
  onModelChange,
  onCredentialChange,
  onRetry,
}: {
  locale: string;
  state: LoadState;
  preference?: AiPreferenceRecord | undefined;
  pending: boolean;
  onChange: (enabled: boolean) => void;
  onProviderChange: (provider: AiPreferenceRecord["provider"]) => void;
  onModelChange?: (
    purpose: keyof NonNullable<AiPreferenceRecord["selectedModels"]>,
    modelId: string,
  ) => void;
  onCredentialChange?: (provider: "google" | "gateway", apiKey: string | null) => Promise<void>;
  onRetry: () => void;
}) {
  const labels = getMessages(locale).AuthSections;
  const id = useId(),
    description = useId();
  let content: ReactNode;
  if (state === "loading")
    content = (
      <div role="status" className="flex min-h-10 items-center text-muted-foreground">
        <Spinner />
      </div>
    );
  else if (state === "error" || !preference)
    content = (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="alert" className="text-xs text-muted-foreground">
          {labels.aiPreferenceUnavailable}
        </p>
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          {labels.aiRetry}
        </Button>
      </div>
    );
  else
    content = (
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {labels.aiEnableLabel}
          </label>
          <p id={description} className="text-xs text-muted-foreground">
            {labels.aiEnableDescription}
          </p>
          {pending && (
            <span role="status" className="text-xs text-muted-foreground">
              {labels.aiSaving}
            </span>
          )}
        </div>
        <Switch
          id={id}
          aria-describedby={description}
          checked={preference.enabled}
          disabled={pending}
          onCheckedChange={onChange}
        />
      </div>
    );
  return (
    <FormShell className="min-w-0 w-full gap-4">
      <FormSection title={labels.aiFeatures} description={labels.aiFeaturesDescription}>
        {content}
      </FormSection>
      {preference && state === "data" && (
        <>
          <FormSection title={labels.aiProvider} description={labels.aiProviderDescription}>
            <div className="grid min-w-0 gap-3 rounded-md border bg-muted/25 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Active provider</span>
                <Badge
                  size="sm"
                  variant={preference.availability[preference.provider] ? "success" : "secondary"}
                >
                  {preference.availability[preference.provider]
                    ? labels.aiProviderConfigured
                    : labels.aiProviderNotConfigured}
                </Badge>
              </div>
              <div className="relative min-w-0">
                <select
                  aria-label={labels.aiProvider}
                  className={modelSelectClass}
                  value={preference.provider}
                  disabled={pending}
                  onChange={(e) =>
                    onProviderChange(e.target.value as AiPreferenceRecord["provider"])
                  }
                >
                  {(preference.development || preference.provider === "ollama") && (
                    <option disabled={!preference.development} value="ollama">
                      Ollama (development only)
                    </option>
                  )}
                  <option value="google">Google Gemini</option>
                  <option value="gateway">Vercel AI Gateway</option>
                </select>
                <SelectChevron />
              </div>
              <dl className="grid gap-2 divide-y">
                {(["ollama", "google", "gateway"] as const)
                  .filter(
                    (provider) =>
                      provider !== "ollama" ||
                      preference.development ||
                      preference.provider === "ollama",
                  )
                  .map((provider) => (
                    <div
                      key={provider}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-2 pt-2 first:pt-0"
                    >
                      <dt className="text-xs font-medium">{providerName(provider)}</dt>
                      <dd className="text-xs text-muted-foreground">
                        {preference.availability[provider]
                          ? labels.aiProviderConfigured
                          : labels.aiProviderNotConfigured}
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>
          </FormSection>
          {preference.modelOptions && preference.selectedModels && (
            <FormSection
              title="Models by purpose"
              description={`Choose a model for each AI task with ${providerName(preference.provider)}.`}
            >
              <div className="grid min-w-0 gap-3">
                {(
                  [
                    ["documentProcessing", labels.aiDocumentProcessing, "document_processing"],
                    ["summarization", labels.aiSummarization, "summarization"],
                    ["embedding", labels.aiEmbedding, "embedding"],
                    ["chat", labels.aiChat, "chat"],
                    ["vision", "OCR / vision", "ocr"],
                  ] as const
                ).map(([purpose, label, operation]) => (
                  <label
                    key={purpose}
                    className="grid min-w-0 items-center gap-2 sm:grid-cols-[minmax(7rem,1fr)_minmax(0,2fr)]"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                      <PurposeIcon operation={operation} />
                      {label}
                    </span>
                    <span className="relative min-w-0">
                      <select
                        className={modelSelectClass}
                        disabled={pending || !preference.modelOptions?.[purpose].length}
                        value={preference.selectedModels?.[purpose] ?? ""}
                        onChange={(e) => onModelChange?.(purpose, e.target.value)}
                      >
                        {!preference.modelOptions?.[purpose].length && (
                          <option value="">No installed model</option>
                        )}
                        {preference.modelOptions?.[purpose].map((model) => (
                          <option key={model} value={model}>
                            {model}
                          </option>
                        ))}
                      </select>
                      <SelectChevron />
                    </span>
                  </label>
                ))}
              </div>
            </FormSection>
          )}
          {onCredentialChange && (
            <FormSection
              title="Provider API keys"
              description="Manage your own provider credentials. Saved keys are never displayed."
            >
              {(preference.credentials ?? []).map((credential) => (
                <CredentialField
                  key={credential.provider}
                  credential={credential}
                  onChange={onCredentialChange}
                />
              ))}
            </FormSection>
          )}
          <FormSection title="Data and privacy">
            <div className="flex min-w-0 items-start gap-3 rounded-md bg-muted/40 p-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              />
              <div className="grid min-w-0 gap-2 text-xs text-muted-foreground">
                <p>{labels.aiProviderCloudNotice}</p>
                <p>{labels.aiProviderIndexNotice}</p>
              </div>
            </div>
          </FormSection>
        </>
      )}
    </FormShell>
  );
}

const modelSelectClass =
  "min-h-9 w-full min-w-0 appearance-none truncate rounded-md border border-input bg-background ps-3 pe-8 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 sm:text-sm";

function SelectChevron() {
  return (
    <ChevronDown
      aria-hidden="true"
      className="pointer-events-none absolute end-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
    />
  );
}

function CredentialField({
  credential,
  onChange,
}: {
  credential: AiPreferenceRecord["credentials"][number];
  onChange: (provider: "google" | "gateway", apiKey: string | null) => Promise<void>;
}) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function save(value: string | null) {
    setKey("");
    setBusy(true);
    setError(false);
    try {
      await onChange(credential.provider, value);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid min-w-0 gap-3 rounded-md border p-3">
      <label className="grid min-w-0 gap-2 text-sm">
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2 font-medium">
            <KeyRound aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            {providerName(credential.provider)}
          </span>
          <Badge size="sm" variant={credential.configured ? "success" : "secondary"}>
            {credential.configured ? "Saved" : "No personal key"}
          </Badge>
        </span>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          className="min-h-9 min-w-0 rounded-md border border-input bg-background px-3 text-base sm:text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={credential.configured ? "Key saved" : "Enter an API key"}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !key.trim()}
          onClick={() => void save(key.trim())}
        >
          {credential.configured ? "Replace key" : "Save key"}
        </Button>
        {credential.configured && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void save(null)}>
            Remove saved key
          </Button>
        )}
      </div>
      {credential.sharedCredential && (
        <p className="text-xs text-muted-foreground">Server-configured cloud credential</p>
      )}
      {credential.developmentFallback && (
        <p className="text-xs text-muted-foreground">Development credential configured</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          Could not update the key.
        </p>
      )}
    </div>
  );
}

function PurposeIcon({
  operation,
}: {
  operation: AiUsageRecord["byOperation"][number]["operation"];
}) {
  const paths = {
    document_processing: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </>
    ),
    embedding: (
      <>
        <path d="m12 2 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 17l9 5 9-5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
    summarization: (
      <>
        <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h4" />
      </>
    ),
    ocr: <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M8 12h8" />,
    chat: <path d="M4 5h16v12H9l-5 4V5z" />,
  } as const;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0 text-muted-foreground"
    >
      {paths[operation]}
    </svg>
  );
}

export function PersonalAiUsage({ locale, usage }: { locale: string; usage: AiUsageRecord }) {
  const labels = getMessages(locale).AuthSections;
  const number = deviceNumberFormatter(locale);

  const format = (value: number) => number.format(value);
  const operationNames = {
    document_processing: labels.aiDocumentProcessing,
    embedding: labels.aiEmbedding,
    search: labels.aiSearch,
    summarization: labels.aiSummarization,
    chat: labels.aiChat,
    ocr: "OCR / vision",
  } as const;
  const outcomes = [
    [labels.aiSuccessful, usage.successful, "success"],
    [labels.aiFailed, usage.failed, "error"],
    [labels.aiPending, usage.pending, "warning"],
  ] as const;
  const tokens = [
    [labels.aiInputTokens, usage.inputTokens],
    [labels.aiOutputTokens, usage.outputTokens],
    [labels.aiEmbeddingTokens, usage.embeddingTokens],
  ] as const;
  const unavailableTokens = tokens.filter(([, value]) => value == null).map(([label]) => label);
  const measuredTokens = tokens.filter(([, value]) => value != null);
  const operations = [...usage.byOperation].sort(
    (a, b) => b.chargedTokens - a.chargedTokens || b.reservedTokens - a.reservedTokens,
  );
  const providers = new Map<
    string,
    { calls: number; chargedTokens: number; reservedTokens: number }
  >();
  for (const row of usage.byModelPurpose ?? []) {
    const previous = providers.get(row.provider) ?? {
      calls: 0,
      chargedTokens: 0,
      reservedTokens: 0,
    };
    providers.set(row.provider, {
      calls: previous.calls + row.calls,
      chargedTokens: previous.chargedTokens + row.chargedTokens,
      reservedTokens: previous.reservedTokens + row.reservedTokens,
    });
  }
  return (
    <FormShell className="w-full min-w-0 gap-4">
      <QuotaAllowance
        kind="tokens"
        locale={locale}
        used={usage.chargedTokens}
        reserved={usage.reservedTokens}
        remaining={usage.remainingTokens}
        limit={usage.allowanceTokens}
        format={format}
        labels={{
          title: labels.aiTokenAllowance,
          used: labels.aiUsed,
          reserved: labels.aiReserved,
          remaining: labels.aiRemaining,
        }}
      />
      <section className="grid min-w-0 gap-3">
        <h3 className="text-sm font-medium">{labels.aiByPurpose}</h3>
        <BarList
          data={operations.map((item) => ({
            key: item.operation,
            name: operationNames[item.operation],
            value: item.chargedTokens,
            icon: <PurposeIcon operation={item.operation} />,
            ...(item.calls > 0 || item.reservedTokens > 0
              ? {
                  meta: (
                    <Badge
                      size="sm"
                      variant="secondary"
                      title={labels.aiRequests}
                      aria-label={`${labels.aiRequests}: ${format(item.calls)}`}
                    >
                      {format(item.calls)}
                    </Badge>
                  ),
                }
              : {}),
            ...(item.reservedTokens > 0
              ? {
                  description: (
                    <>
                      {labels.aiReserved}: {format(item.reservedTokens)}
                    </>
                  ),
                }
              : {}),
          }))}
          sortOrder="none"
          valueFormatter={format}
          color="var(--primary)"
          className="gap-0 [&_[data-slot=bar-list-row]]:gap-2"
        />
      </section>
      <section className="grid min-w-0 gap-3 border-t pt-3">
        <h3 className="text-sm font-medium">{labels.aiRequests}</h3>
        <Card className="grid min-w-0 gap-3 p-3 shadow-none! before:hidden">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs text-muted-foreground">All time</span>
            <strong className="text-xl font-semibold tabular-nums">{format(usage.calls)}</strong>
          </div>
          <dl className="grid min-w-0 grid-cols-3 gap-2">
            {outcomes.map(([label, value, variant]) => (
              <div key={label} className="grid min-w-0 gap-1 rounded-md bg-muted/45 p-2">
                <dt>
                  <Badge
                    className="h-auto min-w-0 max-w-full whitespace-normal wrap-break-word text-left"
                    size="sm"
                    variant={value ? variant : "secondary"}
                  >
                    {label}
                  </Badge>
                </dt>
                <dd className="text-lg font-semibold tabular-nums wrap-break-word">
                  {format(value)}
                </dd>
              </div>
            ))}
          </dl>
          {usage.calls === 0 ? (
            <p className="text-xs text-muted-foreground">{labels.aiNoActivity}</p>
          ) : (
            <>
              <dl className="grid min-w-0 grid-cols-2 gap-2 border-t pt-3 sm:grid-cols-3">
                {measuredTokens.map(([label, value]) => (
                  <div key={label} className="grid min-w-0 gap-1">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-base font-semibold tabular-nums wrap-break-word">
                      {value == null ? labels.aiUnavailable : format(value)}
                    </dd>
                  </div>
                ))}
              </dl>
              {unavailableTokens.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {labels.aiUnavailable}: {unavailableTokens.join(" · ")}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Measured requests: {format(usage.knownTokenCalls)} · {labels.aiUnknownTokenCalls}:{" "}
                {format(usage.unknownTokenCalls)}
                {" · "}Total request time: {number.format(usage.elapsedMs / 1000)}s
              </p>
            </>
          )}
        </Card>
        <p className="text-xs text-muted-foreground">
          This ledger records tokens and requests, not provider billing charges.
        </p>
      </section>
      <section className="grid min-w-0 gap-2 border-t pt-3">
        <h3 className="text-sm font-medium">Usage by module</h3>
        {(usage.byModule ?? []).length ? (
          <BarList
            data={(usage.byModule ?? []).map((row) => ({
              key: row.module,
              name: row.module,
              value: row.chargedTokens,
              description: `${labels.aiRequests}: ${format(row.calls)} · ${labels.aiReserved}: ${format(row.reservedTokens)}`,
            }))}
            color="var(--primary)"
            valueFormatter={format}
          />
        ) : (
          <p className="text-xs text-muted-foreground">{labels.aiNoActivity}</p>
        )}
      </section>
      <section className="grid min-w-0 gap-2 border-t pt-3">
        <h3 className="text-sm font-medium">Usage by provider</h3>
        {providers.size ? (
          <BarList
            data={[...providers].map(([provider, row]) => ({
              key: provider,
              name: providerName(provider),
              value: row.chargedTokens,
              description: `${labels.aiRequests}: ${format(row.calls)} · ${labels.aiReserved}: ${format(row.reservedTokens)}`,
            }))}
            color="var(--primary)"
            valueFormatter={format}
          />
        ) : (
          <p className="text-xs text-muted-foreground">{labels.aiNoActivity}</p>
        )}
      </section>
      {usage.byModel.length > 0 && (
        <details className="group min-w-0 border-t pt-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            Model token totals{" "}
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <ul className="grid min-w-0 divide-y pt-2">
            {usage.byModel.map((row) => (
              <li
                key={JSON.stringify([row.provider, row.model])}
                className="grid min-w-0 gap-1 py-2 text-xs"
              >
                <strong className="wrap-break-word">{row.model}</strong>
                <p className="text-muted-foreground wrap-break-word">
                  {providerName(row.provider)} · {labels.aiRequests}: {format(row.calls)}
                </p>
                <dl className="grid min-w-0 grid-cols-3 gap-2">
                  {(
                    [
                      [labels.aiInputTokens, row.inputTokens],
                      [labels.aiOutputTokens, row.outputTokens],
                      [labels.aiEmbeddingTokens, row.embeddingTokens],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-muted-foreground wrap-break-word">{label}</dt>
                      <dd className="font-medium tabular-nums wrap-break-word">
                        {value == null ? labels.aiUnavailable : format(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </details>
      )}
      <AiUsageBreakdown
        locale={locale}
        rows={usage.byModelPurpose ?? []}
        purposeLabel={(key) =>
          operationNames[key as keyof typeof operationNames] ??
          {
            "document.classification": labels.aiDocumentProcessing,
            "document.extraction": labels.aiDocumentProcessing,
            "document.summary": labels.aiSummarization,
            "document.ocr": "OCR / vision",
            "assistant.chat": labels.aiChat,
            "embedding.index": labels.aiEmbedding,
            "embedding.search": labels.aiSearch,
          }[key] ??
          key
        }
        labels={{
          title: "Usage by provider, model and purpose",
          empty: labels.aiNoActivity,
          provider: labels.aiProvider,
          model: "Model",
          purpose: labels.aiByPurpose,
          module: "Module",
          requests: labels.aiRequests,
          input: labels.aiInputTokens,
          output: labels.aiOutputTokens,
          embedding: labels.aiEmbeddingTokens,
          charged: labels.aiUsed,
          reserved: labels.aiReserved,
          successful: labels.aiSuccessful,
          failed: labels.aiFailed,
          pending: labels.aiPending,
          notReported: labels.aiUnavailable,
        }}
      />
    </FormShell>
  );
}
