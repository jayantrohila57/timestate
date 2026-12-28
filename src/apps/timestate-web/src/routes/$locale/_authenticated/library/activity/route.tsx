import { createFileRoute, Outlet } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";

export const Route = createFileRoute("/$locale/_authenticated/library/activity")({
  component: Outlet,
  notFoundComponent: RouteNotFound,
});
