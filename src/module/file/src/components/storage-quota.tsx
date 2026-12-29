import type { StorageQuota, StorageQuotaSegment } from "../schema/file.schema.js";

import { deviceNumberFormatter } from "@timestate/feature-intl";
import { Card } from "@timestate/packages-ui/components/card";
import { FileType } from "@timestate/packages-ui/components/file-type";
import { QuotaAllowance } from "@timestate/packages-ui/components/quota-allowance";

export function formatStorageBytes(value: number, locale: string) {
  const units = [
    ["gigabyte", 1_000_000_000],
    ["megabyte", 1_000_000],
    ["kilobyte", 1_000],
    ["byte", 1],
  ] as const;
  const [unit, divisor] = units.find(([, size]) => value >= size) ?? units[3];
  return deviceNumberFormatter(locale, {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumFractionDigits: 2,
  }).format(value / divisor);
}

const categoryColors: Record<StorageQuotaSegment["id"], string> = {
  bank_statement: "#3b82f6",
  credit_card_statement: "#14b8a6",
  loan: "#f59e0b",
  fixed_deposit: "#6366f1",
  savings: "#22c55e",
  investment: "#a855f7",
  retirement: "#8b5cf6",
  insurance: "#06b6d4",
  payment: "#0d9488",
  tax: "#f97316",
  receipt: "#0ea5e9",
  other: "#ec4899",
  uncategorized: "#64748b",
  trash: "#ef4444",
  staging: "#78716c",
  reserved: "#94a3b8",
};

type TypeSegment = StorageQuota["typeSegments"][number];
const typeColors: Record<TypeSegment["id"], string> = {
  pdf: "#ef4444",
  xls: "#16a34a",
  xlsx: "#22c55e",
  csv: "#14b8a6",
  txt: "#64748b",
  jpeg: "#8b5cf6",
  png: "#ec4899",
  webp: "#0ea5e9",
  tiff: "#f59e0b",
  bmp: "#6366f1",
  gif: "#f97316",
  unknown: "#94a3b8",
  trash: "#b91c1c",
  staging: "#78716c",
  reserved: "#94a3b8",
};

type StorageQuotaLabels = {
  storageQuota: string;
  storageQuotaDescription: string;
  storageUsed: string;
  storageReserved: string;
  storageRemaining: string;
  storageByCategory: string;
  storageByType: string;
  storageUnknownType: string;
  storageAvailable: string;
  storageCategoryLabels: Record<StorageQuotaSegment["id"], string>;
};

type DisplaySegment = {
  id: string;
  name: string;
  value: number;
  count: number;
  color: string;
  fileKind?: string;
};
function displaySegments(
  quota: StorageQuota,
  labels: StorageQuotaLabels,
  byType: boolean,
): DisplaySegment[] {
  if (!byType)
    return quota.segments
      .map((segment) => ({
        id: segment.id,
        name: labels.storageCategoryLabels[segment.id],
        value: segment.bytes,
        count: segment.count,
        color: categoryColors[segment.id],
      }))
      .sort((a, b) => b.value - a.value);
  return quota.typeSegments
    .map((segment) => {
      const id = segment.id;
      const special = id === "trash" || id === "staging" || id === "reserved";
      const name = special
        ? labels.storageCategoryLabels[id]
        : id === "unknown"
          ? labels.storageUnknownType
          : id.toUpperCase();
      return {
        id,
        name,
        value: segment.bytes,
        count: segment.count,
        color: typeColors[id],
        ...(!special && id !== "unknown" ? { fileKind: id } : {}),
      };
    })
    .sort((a, b) => b.value - a.value);
}

export function PersonalStorageQuota({
  locale,
  quota,
  labels,
  byType = true,
}: {
  locale: string;
  quota: StorageQuota;
  labels: StorageQuotaLabels;
  byType?: boolean;
}) {
  const format = (bytes: number) => formatStorageBytes(bytes, locale);
  const segments = displaySegments(quota, labels, byType);
  const chartSegments = [
    ...segments,
    {
      name: labels.storageAvailable,
      value: quota.remainingBytes,
      color: "var(--border)",
    },
  ];
  return (
    <QuotaAllowance
      kind="storage"
      locale={locale}
      used={quota.usedBytes}
      reserved={quota.reservedBytes}
      remaining={quota.remainingBytes}
      limit={quota.limitBytes}
      format={format}
      labels={{
        title: labels.storageQuota,
        used: labels.storageUsed,
        reserved: labels.storageReserved,
        remaining: labels.storageRemaining,
      }}
      segments={chartSegments}
    />
  );
}

export function PersonalStorageCategoryBreakdown({
  locale,
  quota,
  labels,
  byType = false,
}: {
  locale: string;
  quota: StorageQuota;
  labels: StorageQuotaLabels;
  byType?: boolean;
}) {
  const number = deviceNumberFormatter(locale);
  const format = (bytes: number) => formatStorageBytes(bytes, locale);
  const segments = displaySegments(quota, labels, byType);
  return (
    <div className="grid min-w-0 gap-1">
      <dl className="grid min-w-0 gap-1.5">
        {segments.map((segment) => (
          <Card
            key={segment.id}
            className="flex min-w-0 flex-row items-center gap-2 rounded-md bg-background p-2 shadow-none! before:hidden"
          >
            <dt className="flex min-w-0 flex-1 items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: segment.color }}
              />
              {segment.fileKind && (
                <FileType
                  type={segment.fileKind}
                  size="mini"
                  className="size-5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 wrap-break-word">{segment.name}</span>
            </dt>
            <dd className="flex shrink-0 items-baseline gap-2 tabular-nums">
              <span className="text-xs text-muted-foreground">
                ({number.format(segment.count)})
              </span>
              <span className="text-sm font-medium">{format(segment.value)}</span>
            </dd>
          </Card>
        ))}
        <Card className="flex min-w-0 flex-row items-center gap-2 rounded-md bg-background p-2 shadow-none! before:hidden">
          <dt className="flex min-w-0 flex-1 items-center gap-2 text-sm">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm bg-border" />
            {labels.storageAvailable}
          </dt>
          <dd className="text-sm font-medium tabular-nums">{format(quota.remainingBytes)}</dd>
        </Card>
      </dl>
    </div>
  );
}
