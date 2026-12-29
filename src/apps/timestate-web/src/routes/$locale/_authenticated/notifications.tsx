import { createFileRoute } from "@tanstack/react-router";

import { AccountNotificationsInboxContent } from "@/lib/account-content";

export const Route = createFileRoute("/$locale/_authenticated/notifications")({
  component: NotificationsPage,
});
function NotificationsPage() {
  const { locale } = Route.useParams();
  const { session } = Route.useRouteContext();
  return (
    <div className="mx-auto w-full max-w-4xl p-3 sm:p-5">
      <AccountNotificationsInboxContent locale={locale} session={session} />
    </div>
  );
}
