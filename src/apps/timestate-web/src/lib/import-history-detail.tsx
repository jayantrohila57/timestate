import type { SupportedLocale } from "@timestate/feature-intl";
import type { ReactNode } from "react";

import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { ApiFailure, useMutationFeedback } from "@timestate/feature-query-kit";
import { useUploaderKit } from "@timestate/feature-uploader-kit/provider";
import { useUploaderQueue } from "@timestate/feature-uploader-kit/queue-provider";
import { fileGet } from "@timestate/module-file/client";
import { importGet } from "@timestate/module-upload/client";
import { ImportHistoryDetail } from "@timestate/module-upload/components";
import { urlRegistry } from "@timestate/packages-config/url-registry";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@timestate/packages-ui/components/empty";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
} from "@timestate/packages-ui/components/sheet";

import { authScope } from "@/lib/auth-query";
import { useImportHistoryLabels } from "@/lib/import-history-labels";
import { historyRefetchInterval } from "@/lib/import-history-sync";

export function HistoryDetailSheet({
  open,
  onClose,
  finalFocus,
  direction,
  title,
  description,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  finalFocus: () => HTMLElement | false;
  direction: "ltr" | "rtl";
  title: string;
  description: string;
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetPopup
        side={direction === "rtl" ? "left" : "right"}
        finalFocus={finalFocus}
        className="w-full max-w-full sm:max-w-2xl"
        closeProps={{ "aria-label": closeLabel }}
      >
        <SheetHeader className="shrink-0 border-b px-4 py-3 pe-12">
          <SheetTitle className="text-base leading-5">{title}</SheetTitle>
          <SheetDescription className="text-xs">{description}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col">
          <SheetPanel className="min-w-0 p-3 sm:p-4" scrollFade={false}>
            {children}
          </SheetPanel>
        </div>
      </SheetPopup>
    </Sheet>
  );
}

/** One owner-scoped detail data path shared by sheet and legacy direct route. */
export function HistoryDetailContent({
  locale,
  actorId,
  uploadId,
  canWrite,
  onBack,
  onWorkflowHandoff,
  embedded = false,
  active = true,
}: {
  locale: SupportedLocale;
  actorId: string;
  uploadId: string;
  canWrite: boolean;
  onBack: () => void;
  onWorkflowHandoff?: () => Promise<void>;
  embedded?: boolean;
  active?: boolean;
}) {
  const navigate = useNavigate();
  const labels = useImportHistoryLabels();
  const t = useTranslations("Web.importHistory");
  const feedback = useMutationFeedback();
  const queue = useUploaderQueue();
  const { open } = useUploaderKit();
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  const alive = useRef(true),
    busy = useRef(false);
  const [workflowPending, setWorkflowPending] = useState(false);
  const [filePending, setFilePending] = useState(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const scope = authScope(locale, actorId);
  const query = useQuery({
    ...importGet.query(
      scope,
      { query: {}, params: { id: uploadId }, body: {} },
      { enabled: active },
    ),
    refetchInterval: (q) =>
      active &&
      historyRefetchInterval(
        q.state.data ? [q.state.data] : undefined,
        q.state.status === "error",
        4000,
      ),
    refetchIntervalInBackground: false,
  });
  if (query.isError && query.error instanceof ApiFailure && query.error.code === "NOT_FOUND") {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("detailNotFound")}</EmptyTitle>
          <EmptyDescription>{t("detailNotFoundDescription")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const validBatch = query.data?.id === uploadId ? query.data : undefined;
  async function showWorkflow(id: string) {
    if (!(activeRef.current && canWrite) || busy.current || id !== uploadId || !validBatch) return;
    busy.current = true;
    setWorkflowPending(true);
    try {
      // showBatch owns its load/feedback lifecycle. Don't send redundant notifications.
      const success = await queue.showBatch(id);
      if (!(alive.current && activeRef.current)) return;
      if (success) {
        if (onWorkflowHandoff) await onWorkflowHandoff();
        open();
      } else void query.refetch();
    } finally {
      busy.current = false;
      if (alive.current) setWorkflowPending(false);
    }
  }
  async function showFile(fileId: string) {
    if (
      !activeRef.current ||
      busy.current ||
      !validBatch?.items.some((item) => item.fileId === fileId)
    )
      return;
    busy.current = true;
    setFilePending(true);
    const toast = feedback.begin(labels.openLibraryFile, t("openingFile"));
    try {
      const file = await fileGet.call(scope, { query: {}, params: { id: fileId }, body: {} });
      if (file.id !== fileId) throw new Error("File mismatch");
      if (!(alive.current && activeRef.current)) {
        feedback.finish(toast, "failed", t("openFileCanceled"));
        return;
      }
      await navigate({
        to: urlRegistry.web.library.path,
        params: { locale },
        search: { fileId, folderId: file.folderId ?? undefined },
      });
      feedback.finish(toast, "success", t("openedFile"));
    } catch {
      feedback.finish(toast, "error", t("openFileFailed"));
    } finally {
      busy.current = false;
      if (alive.current) setFilePending(false);
    }
  }
  return (
    <ImportHistoryDetail
      batch={validBatch}
      loading={query.isPending}
      error={query.isError || Boolean(query.data && !validBatch)}
      labels={labels}
      onRetry={() => void query.refetch()}
      onBack={onBack}
      embedded={embedded}
      workflowPending={workflowPending}
      filePending={filePending}
      onShowWorkflow={canWrite ? (id) => void showWorkflow(id) : undefined}
      onFile={(id) => void showFile(id)}
    />
  );
}
