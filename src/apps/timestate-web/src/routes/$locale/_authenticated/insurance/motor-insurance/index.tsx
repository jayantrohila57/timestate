import { createFileRoute } from "@tanstack/react-router";

import { WebEmptyState } from "@/lib/web-empty-state";

export const Route = createFileRoute("/$locale/_authenticated/insurance/motor-insurance/")({
  component: WebEmptyState,
});
