import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/library/history/$uploadId/")({
  component: () => null,
});
