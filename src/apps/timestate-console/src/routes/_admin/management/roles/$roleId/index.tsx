import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/management/roles/$roleId/")({
  component: () => null,
});
