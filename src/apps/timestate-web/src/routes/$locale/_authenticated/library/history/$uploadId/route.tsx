import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/library/history/$uploadId")({
  component: Outlet,
});
