import { createFileRoute, Outlet } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";

export const Route = createFileRoute("/_admin/management/sessions")({
  component: Outlet,
  notFoundComponent: RouteNotFound,
});
