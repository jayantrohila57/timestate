import { createFileRoute, Outlet } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";

export const Route = createFileRoute("/_admin/management/users")({
  component: Outlet,
  notFoundComponent: RouteNotFound,
});
