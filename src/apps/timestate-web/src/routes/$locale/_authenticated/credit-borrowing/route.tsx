import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation } from "@timestate/packages-config/url-registry";

import { FinanceSection } from "@/lib/finance-section";

export const Route = createFileRoute("/$locale/_authenticated/credit-borrowing")({
  component: () => (
    <FinanceSection domain={urlNavigation.web.finance[1]}>
      <Outlet />
    </FinanceSection>
  ),
});
