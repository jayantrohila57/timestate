import { createFileRoute } from "@tanstack/react-router";

import { FinanceSection } from "@/lib/finance-section";

export const Route = createFileRoute("/$locale/_authenticated/finance/$domain/$category/")({
  component: FinanceSection,
});
