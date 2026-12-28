import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/investments/gold-commodities")({
  component: Outlet,
});
