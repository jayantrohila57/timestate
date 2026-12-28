import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/system/audits/$auditId/")({
  component: () => null,
});
