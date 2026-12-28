import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation } from "@timestate/packages-config/url-registry";

import { FinanceSection } from "@/lib/finance-section";

export const Route = createFileRoute("/$locale/_authenticated/payments")({
  component: () => (
    <FinanceSection domain={urlNavigation.web.finance[5]}>
      <Outlet />
    </FinanceSection>
  ),
});
