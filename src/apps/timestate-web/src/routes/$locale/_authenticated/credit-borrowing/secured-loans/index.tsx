import { createFileRoute } from "@tanstack/react-router";

import { WebEmptyState } from "@/lib/web-empty-state";

export const Route = createFileRoute("/$locale/_authenticated/credit-borrowing/secured-loans/")({
  component: WebEmptyState,
});
