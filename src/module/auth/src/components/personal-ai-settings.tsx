import type { AiPreferenceRecord, AiUsageRecord } from "../schema/auth.ai.schema.js";

import { type ReactNode, useId, useState } from "react";

import { FormSection, FormShell } from "@timestate/feature-form-kit/layout";
import { deviceNumberFormatter, getMessages } from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { BarList } from "@timestate/packages-ui/components/bar-list";
import { Button } from "@timestate/packages-ui/components/button";
import { QuotaAllowance } from "@timestate/packages-ui/components/quota-allowance";
import { Spinner } from "@timestate/packages-ui/components/spinner";
import { Switch } from "@timestate/packages-ui/components/switch";

import { AiUsageBreakdown } from "./personal-ai-usage-breakdown.js";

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
    <FormSection title={labels.aiFeatures} description={labels.aiFeaturesDescription}>
      {content}
      {preference && state === "data" && (
        <div className="grid min-w-0 gap-2 border-t pt-3">
          <h3 className="text-sm font-medium">{labels.aiProvider}</h3>
          <p className="text-xs text-muted-foreground">{labels.aiProviderDescription}</p>
          <select
            aria-label={labels.aiProvider}
            className="h-8 w-full rounded-md border bg-background px-2 text-sm"
            value={preference.provider}
            disabled={pending}
            onChange={(e) => onProviderChange(e.target.value as AiPreferenceRecord["provider"])}
          >
            {(preference.development || preference.provider === "ollama") && (
              <option disabled={!preference.development} value="ollama">
                Ollama (development only)
              </option>
            )}
            <option value="google">Google Gemini</option>
            <option value="gateway">Vercel AI Gateway</option>
          </select>
          {preference.modelOptions && preference.selectedModels && (
            <div className="grid gap-2 border-t pt-3">
              <h3 className="text-sm font-medium">Models by purpose</h3>
              {(
                [
                  ["documentProcessing", labels.aiDocumentProcessing],
                  ["summarization", labels.aiSummarization],
                  ["embedding", labels.aiEmbedding],
                  ["chat", labels.aiChat],
                  ["vision", "OCR / vision"],
                ] as const
              ).map(([purpose, label]) => (
                <label key={purpose} className="grid gap-1 text-xs">
                  {label}
                  <select
                    className="h-8 w-full rounded-md border bg-background px-2 text-sm"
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
                </label>
              ))}
            </div>
          )}
          {onCredentialChange && (
            <div className="grid gap-2 border-t pt-3">
              <h3 className="text-sm font-medium">Provider API keys</h3>
              {(preference.credentials ?? []).map((credential) => (
                <CredentialField
                  key={credential.provider}
                  credential={credential}
                  onChange={onCredentialChange}
                />
              ))}
            </div>
          )}
          <div className="grid gap-1 text-xs text-muted-foreground">
            {(["ollama", "google", "gateway"] as const).map((provider) => (
              <div key={provider} className="flex items-center justify-between gap-2">
                <span>
                  {provider === "ollama"
                    ? "Ollama"
                    : provider === "google"
                      ? "Google Gemini"
                      : "Vercel AI Gateway"}
                </span>
                <span>
                  {preference.availability[provider]
                    ? labels.aiProviderConfigured
                    : labels.aiProviderNotConfigured}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{labels.aiProviderCloudNotice}</p>
          <p className="text-xs text-muted-foreground">{labels.aiProviderIndexNotice}</p>
        </div>
      )}
    </FormSection>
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
    <div className="grid gap-1">
      <label className="grid gap-1 text-xs">
        {credential.provider === "google" ? "Google Gemini" : "Vercel AI Gateway"}
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          className="h-8 rounded-md border bg-background px-2"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={credential.configured ? "Key saved" : "Enter an API key"}
        />
      </label>
      <div className="flex items-center gap-2">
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
      className="size-3.5"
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
  return (
    <FormShell className="w-full min-w-0 gap-3">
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
      <section className="grid min-w-0 gap-1 border-t pt-3">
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
      <section className="grid min-w-0 gap-2 border-t pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium">{labels.aiRequests}</h3>
          <span className="text-sm font-semibold tabular-nums">{format(usage.calls)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {outcomes.map(([label, value, variant]) => (
            <Badge key={label} size="sm" variant={variant}>
              {label} <span className="tabular-nums">{format(value)}</span>
            </Badge>
          ))}
        </div>
        {usage.calls === 0 ? (
          <p className="text-xs text-muted-foreground">{labels.aiNoActivity}</p>
        ) : null}
        {usage.calls > 0 && (
          <>
            <dl className="grid gap-1.5">
              {measuredTokens.map(([label, value]) => (
                <div key={label} className="flex min-w-0 items-baseline gap-2">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <span aria-hidden="true" className="min-w-2 flex-1 border-b border-dotted" />
                  <dd className="text-xs font-medium tabular-nums">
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
            {usage.unknownTokenCalls > 0 && (
              <p className="text-xs text-muted-foreground">
                {labels.aiUnknownTokenCalls}: {format(usage.unknownTokenCalls)}
              </p>
            )}
          </>
        )}
      </section>
      <section className="grid gap-2 border-t pt-3">
        <h3 className="text-sm font-medium">Usage by module</h3>
        <BarList
          data={(usage.byModule ?? []).map((row) => ({
            key: row.module,
            name: row.module,
            value: row.chargedTokens,
          }))}
          valueFormatter={format}
        />
      </section>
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
