import { createFileRoute, Outlet } from "@tanstack/react-router";

import { RouteNotFound } from "@/lib/route-states";

export const Route = createFileRoute("/_admin/system/health")({
  component: Outlet,
  notFoundComponent: RouteNotFound,
});
