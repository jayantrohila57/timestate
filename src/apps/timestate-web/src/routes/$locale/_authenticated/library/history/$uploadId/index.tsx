import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { urlRegistry } from "@timestate/packages-config/url-registry";

import { HistoryDetailContent } from "@/lib/import-history-detail";

export const Route = createFileRoute("/$locale/_authenticated/library/history/$uploadId/")({
  component: ImportHistoryDetailPage,
});
/** Existing nested links still work; normal History list clicks now open an overlay. */
function ImportHistoryDetailPage() {
  const { locale, uploadId } = Route.useParams();
  const { session } = Route.useRouteContext();
  const navigate = useNavigate();
  return (
    <HistoryDetailContent
      locale={locale as SupportedLocale}
      actorId={session.id}
      uploadId={uploadId}
      canWrite={session.roles.includes("user") || session.roles.includes("admin")}
      onBack={() => void navigate({ to: urlRegistry.web.history.path, params: { locale } })}
    />
  );
}
