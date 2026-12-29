import type { SupportedLocale } from "@timestate/feature-intl";

import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { importList } from "@timestate/module-upload/client";
import { ImportHistoryList } from "@timestate/module-upload/components";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-query";
import { useImportHistoryLabels } from "@/lib/import-history-labels";

export const Route = createFileRoute("/$locale/_authenticated/library/history/")({
  validateSearch: z.object({
    offset: z.coerce.number().int().min(0).max(1000000).optional().catch(undefined),
  }),
  component: ImportHistoryPage,
});
function ImportHistoryPage() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext(),
    { offset = 0 } = Route.useSearch();
  const navigate = useNavigate(),
    labels = useImportHistoryLabels();
  const scope = authScope(locale as SupportedLocale, session.id);
  const limit = 25;
  const query = useQuery({
    ...importList.query(scope, { query: { offset, limit }, params: {}, body: {} }),
    refetchInterval: 3000,
  });
  return (
    <ImportHistoryList
      batches={query.data?.items ?? []}
      total={query.data?.total ?? 0}
      offset={offset}
      limit={limit}
      loading={query.isPending}
      error={query.isError}
      labels={labels}
      onRetry={() => void query.refetch()}
      onOpen={(uploadId) =>
        void navigate({ to: urlRegistry.web.historyDetail.path, params: { locale, uploadId } })
      }
      onPage={(next) =>
        void navigate({
          to: urlRegistry.web.history.path,
          params: { locale },
          search: { offset: next },
        })
      }
    />
  );
}
