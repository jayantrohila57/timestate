import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/retirement/pension-schemes")({
  component: Outlet,
});
