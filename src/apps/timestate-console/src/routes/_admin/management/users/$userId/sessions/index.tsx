import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/management/users/$userId/sessions/")({
  component: () => null,
});
