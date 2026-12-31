import { createFileRoute, Outlet } from "@tanstack/react-router";

import { SectionFrame } from "@timestate/feature-shell-kit";

import { sectionIcons } from "@/lib/library-navigation";
import { usePagePresentation } from "@/lib/page-presentation";

export const Route = createFileRoute("/$locale/_authenticated/masters/institutions")({
  component: InstitutionsSection,
});

function InstitutionsSection() {
  const page = usePagePresentation("web.institutions");

  return (
    <SectionFrame
      title={page.title}
      description={page.description}
      icon={sectionIcons[page.icon as keyof typeof sectionIcons]}
    >
      <Outlet />
    </SectionFrame>
  );
}
