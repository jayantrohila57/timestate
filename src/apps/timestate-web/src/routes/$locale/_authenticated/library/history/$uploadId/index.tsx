import type { SupportedLocale } from "@timestate/feature-intl";

import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { useUploaderKit } from "@timestate/feature-uploader-kit/provider";
import { useUploaderQueue } from "@timestate/feature-uploader-kit/queue-provider";
import { fileGet } from "@timestate/module-file/client";
import { importGet } from "@timestate/module-upload/client";
import { ImportHistoryDetail } from "@timestate/module-upload/components";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-query";
import { useImportHistoryLabels } from "@/lib/import-history-labels";

export const Route = createFileRoute("/$locale/_authenticated/library/history/$uploadId/")({
  component: ImportHistoryDetailPage,
});
function ImportHistoryDetailPage() {
  const { locale, uploadId } = Route.useParams(),
    { session } = Route.useRouteContext();
  const navigate = useNavigate(),
    labels = useImportHistoryLabels();
  const queue = useUploaderQueue(),
    { open } = useUploaderKit();
  const query = useQuery({
    ...importGet.query(authScope(locale as SupportedLocale, session.id), {
      query: {},
      params: { id: uploadId },
      body: {},
    }),
    refetchInterval: 2500,
  });
  return (
    <ImportHistoryDetail
      batch={query.data}
      loading={query.isPending}
      error={query.isError}
      labels={labels}
      onRetry={() => void query.refetch()}
      onShowWorkflow={
        session.roles.includes("user") || session.roles.includes("admin")
          ? (id) => {
              void queue.showBatch(id).then((success) => {
                if (success) open();
                else void query.refetch();
              });
            }
          : undefined
      }
      onBack={() => void navigate({ to: urlRegistry.web.history.path, params: { locale } })}
      onFile={(fileId) => {
        const scope = authScope(locale as SupportedLocale, session.id);
        void fileGet.call(scope, { query: {}, params: { id: fileId }, body: {} }).then(
          (file) =>
            navigate({
              to: urlRegistry.web.library.path,
              params: { locale },
              search: { fileId, folderId: file.folderId ?? undefined },
            }),
          () =>
            navigate({ to: urlRegistry.web.library.path, params: { locale }, search: { fileId } }),
        );
      }}
    />
  );
}
