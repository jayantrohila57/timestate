import { createFileRoute } from "@tanstack/react-router";

import { SectionFrame } from "@timestate/feature-shell-kit";

import { AccountNotificationsInboxContent } from "@/lib/account-content";
import { sectionIcons } from "@/lib/library-navigation";
import { usePagePresentation } from "@/lib/page-presentation";

export const Route = createFileRoute("/$locale/_authenticated/notifications")({
  component: NotificationsPage,
});
function NotificationsPage() {
  const { locale } = Route.useParams();
  const { session } = Route.useRouteContext();
  const page = usePagePresentation("web.notifications");
  return (
    <SectionFrame
      title={page.title}
      description={page.description}
      icon={sectionIcons[page.icon as keyof typeof sectionIcons]}
    >
      <div className="w-full min-w-0">
        <AccountNotificationsInboxContent locale={locale} session={session} />
      </div>
    </SectionFrame>
  );
}
