import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/insurance/motor-insurance")({
  component: Outlet,
});
