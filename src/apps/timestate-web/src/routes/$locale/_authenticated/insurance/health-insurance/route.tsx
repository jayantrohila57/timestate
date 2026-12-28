import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/insurance/health-insurance")({
  component: Outlet,
});
