import { createFileRoute, Outlet } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal/notifications")({
  component: Outlet,
  notFoundComponent: RouteNotFound,
});
