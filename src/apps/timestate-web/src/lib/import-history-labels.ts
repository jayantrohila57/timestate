import type { ImportHistoryLabels } from "@timestate/module-upload/components";

import { useFormatter, useLocale, useTranslations } from "use-intl";

export function useImportHistoryLabels(): ImportHistoryLabels {
  const t = useTranslations("Web.importHistory");
  const format = useFormatter();
  const locale = useLocale();
  const queue = useTranslations("Web.uploadQueue");
  const categories = useTranslations("AuthSections.storageCategoryLabels");
  return {
    emptyTitle: t("emptyTitle"),
    emptyDescription: t("emptyDescription"),
    loading: t("loading"),
    error: t("error"),
    retry: t("retry"),
    previous: t("previous"),
    next: t("next"),
    back: t("back"),
    openLibraryFile: t("openLibraryFile"),
    viewWorkflow: t("viewWorkflow"),
    resumeProcessing: queue("resumeProcessing"),
    duplicateReused: queue("duplicateReused"),
    aiActivityLocale: locale,
    itemCount: (count) => t("itemCount", { count }),
    finished: (count, total) => t("finished", { count, total }),
    status: (status) => t(`status.${status}`),
    stage: (stage) => t(`stage.${stage}`),
    date: (date) => format.dateTime(new Date(date), "dateTime"),
    bytes: (received, total) =>
      t("bytes", {
        received: format.number(received, "decimal"),
        total: format.number(total, "decimal"),
      }),
    category: (key) => (categories.has(key) ? categories(key) : key),
    reason: (reason) => (t.has(`reason.${reason}`) ? t(`reason.${reason}`) : t("reason.unknown")),
  };
}
