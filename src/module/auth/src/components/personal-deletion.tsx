import type { AccountDeletionOverview } from "../schema/auth.deletion.schema.js";

import { AlertTriangle, File, Folder, Layers, Upload } from "lucide-react";
import { useId, useState } from "react";

import { InlineTextField } from "@timestate/feature-field-kit";
import {
  deviceDateTimeFormatter,
  deviceNumberFormatter,
  getMessages,
} from "@timestate/feature-intl";
import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";

import { ACCOUNT_DELETION_CONFIRMATION } from "../schema/auth.deletion.schema.js";

export function PersonalAccountDeletion({
  locale,
  data,
  pending = false,
  onRequest,
  onCancel,
}: {
  locale: string;
  data: AccountDeletionOverview;
  pending?: boolean;
  onRequest: (confirmation: typeof ACCOUNT_DELETION_CONFIRMATION) => Promise<unknown>;
  onCancel: (id: string) => Promise<unknown>;
}) {
  const labels = getMessages(locale).AuthDeletion;
  const confirmationId = useId();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const locked = busy || pending;
  const active = data.request?.status === "pending";
  const statusLabel = active ? labels.pending : labels.noRequest;
  const canRequest = !active && data.freshSession && confirmation === ACCOUNT_DELETION_CONFIRMATION;
  const date = deviceDateTimeFormatter(locale, { dateStyle: "medium", timeStyle: "short" });
  const number = deviceNumberFormatter(locale);
  const inventory = [
    { icon: File, label: labels.fileRecords, count: data.inventory.fileRecords },
    { icon: Folder, label: labels.folderRecords, count: data.inventory.folderRecords },
    { icon: Upload, label: labels.uploadRecords, count: data.inventory.uploadRecords },
    { icon: Layers, label: labels.uploadChunkRecords, count: data.inventory.uploadChunkRecords },
  ];
  async function run(action: () => Promise<unknown>) {
    if (locked) return;
    setBusy(true);
    setError(false);
    try {
      await action();
      setConfirmation("");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-3">
      <div className="flex min-w-0 items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/5 p-3">
        <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">{labels.sectionTitle}</p>
            <Badge variant="warning">{labels.notAvailable}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{labels.intro}</p>
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{labels.inventoryTitle}</p>
        <p className="text-xs text-muted-foreground">{labels.inventoryDescription}</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {inventory.map(({ icon: Icon, label, count }) => (
            <div
              key={label}
              className="flex items-center gap-2.5 rounded-md border bg-muted/20 p-2.5"
            >
              <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <p className="min-w-0 flex-1 text-xs font-medium">{label}</p>
              <p className="font-semibold tabular-nums text-sm">{number.format(count)}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3 rounded-md border p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={active ? "warning" : "outline"}>
            {data.request?.status === "canceled" ? labels.canceled : statusLabel}
          </Badge>
          {data.request && (
            <span className="text-xs text-muted-foreground">
              {labels.requestDate}: {date.format(new Date(data.request.requestedAt))}
            </span>
          )}
          {data.request?.canceledAt && (
            <span className="text-xs text-muted-foreground">
              {labels.cancelDate}: {date.format(new Date(data.request.canceledAt))}
            </span>
          )}
        </div>
        {active && data.request ? (
          <>
            <p className="text-xs text-muted-foreground">{labels.pendingDescription}</p>
            <Button
              variant="outline"
              disabled={locked}
              onClick={() => void run(() => onCancel(data.request?.id ?? ""))}
            >
              {labels.cancel}
            </Button>
          </>
        ) : (
          <>
            {data.request && (
              <p className="text-xs text-muted-foreground">{labels.canceledDescription}</p>
            )}
            {!data.freshSession && (
              <p className="text-xs text-muted-foreground">{labels.freshRequired}</p>
            )}
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (canRequest) void run(() => onRequest(ACCOUNT_DELETION_CONFIRMATION));
              }}
            >
              <label htmlFor={confirmationId} className="block text-xs font-medium">
                {labels.confirmationLabel}:{" "}
                <code className="break-words">{ACCOUNT_DELETION_CONFIRMATION}</code>
              </label>
              <InlineTextField
                label={labels.confirmationLabel}
                id={confirmationId}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                disabled={locked || !data.freshSession}
                autoComplete="off"
                spellCheck={false}
              />
              <Button type="submit" variant="destructive" disabled={locked || !canRequest}>
                {labels.request}
              </Button>
            </form>
          </>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {labels.requestError}
          </p>
        )}
      </div>
    </div>
  );
}
