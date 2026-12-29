import type { FileList } from "./file-workspace.js";

import { deviceDateTimeFormatter, deviceNumberFormatter } from "@timestate/feature-intl";
import { Button } from "@timestate/packages-ui/components/button";
import { Card } from "@timestate/packages-ui/components/card";
import { FileType, getFileType } from "@timestate/packages-ui/components/file-type";
import {
  Menu,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@timestate/packages-ui/components/menu";
import { Spinner } from "@timestate/packages-ui/components/spinner";

import { formatStorageBytes } from "./storage-quota.js";

export type StorageFileSort = "type" | "size" | "uploaded";
const sorts: readonly StorageFileSort[] = ["uploaded", "type", "size"];

export function PersonalStorageFiles({
  locale,
  labels,
  sortBy,
  onSort,
  data,
  state,
  offset,
  limit,
  onPage,
  onRetry,
}: {
  locale: string;
  labels: {
    storageFiles: string;
    storageSort: string;
    storageSortType: string;
    storageSortSize: string;
    storageSortDate: string;
    storageNoFiles: string;
    storageFilesUnavailable: string;
    storagePrevious: string;
    storageNext: string;
    storageFilesRange: string;
    aiRetry: string;
  };
  sortBy: StorageFileSort;
  onSort: (sort: StorageFileSort) => void;
  data?: FileList | undefined;
  state: "loading" | "error" | "data";
  offset: number;
  limit: number;
  onPage: (offset: number) => void;
  onRetry: () => void;
}) {
  const sortNames = {
    uploaded: labels.storageSortDate,
    type: labels.storageSortType,
    size: labels.storageSortSize,
  };
  const number = deviceNumberFormatter(locale);
  const date = deviceDateTimeFormatter(locale, { dateStyle: "medium" });
  return (
    <section className="grid min-w-0 gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{labels.storageSort}</span>
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                aria-label={`${labels.storageSort}: ${sortNames[sortBy]}`}
              />
            }
          >
            {sortNames[sortBy]} <span aria-hidden="true">⌄</span>
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuRadioGroup
              value={sortBy}
              onValueChange={(value) => {
                const sort = sorts.find((item) => item === value);
                if (sort) onSort(sort);
              }}
            >
              {sorts.map((sort) => (
                <MenuRadioItem key={sort} value={sort}>
                  {sortNames[sort]}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuPopup>
        </Menu>
      </div>
      {state === "loading" ? (
        <div className="flex min-h-12 items-center justify-center" role="status">
          <Spinner />
        </div>
      ) : state === "error" || !data ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground" role="alert">
            {labels.storageFilesUnavailable}
          </p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            {labels.aiRetry}
          </Button>
        </div>
      ) : data.total === 0 ? (
        <p className="text-xs text-muted-foreground">{labels.storageNoFiles}</p>
      ) : (
        <>
          <ul className="grid min-w-0 gap-1.5" aria-label={labels.storageFiles}>
            {data.items.map((file) => (
              <li key={file.id} className="min-w-0">
                <Card className="flex min-w-0 flex-row items-center gap-2 rounded-md bg-background p-2 shadow-none! before:hidden">
                  <FileType
                    type={file.kind ?? getFileType(file.fileName)}
                    size="mini"
                    className="size-6"
                    aria-hidden="true"
                  />
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate text-sm font-medium" title={file.fileName}>
                      {file.fileName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {file.kind?.toUpperCase() ?? file.mimeType} ·{" "}
                      {date.format(new Date(file.createdAt))}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-medium tabular-nums">
                    {formatStorageBytes(file.sizeBytes, locale)}
                  </span>
                </Card>
              </li>
            ))}
          </ul>
          <nav
            className="flex flex-wrap items-center justify-between gap-2"
            aria-label={labels.storageFiles}
          >
            <span className="text-xs text-muted-foreground tabular-nums">
              {labels.storageFilesRange
                .replace("{start}", number.format(data.items.length ? offset + 1 : 0))
                .replace("{end}", number.format(Math.min(data.total, offset + data.items.length)))
                .replace("{total}", number.format(data.total))}
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                disabled={offset === 0}
                onClick={() => onPage(Math.max(0, offset - limit))}
              >
                {labels.storagePrevious}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={offset + limit >= data.total}
                onClick={() => onPage(offset + limit)}
              >
                {labels.storageNext}
              </Button>
            </div>
          </nav>
        </>
      )}
    </section>
  );
}
