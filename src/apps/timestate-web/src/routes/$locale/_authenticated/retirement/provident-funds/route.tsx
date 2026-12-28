import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/retirement/provident-funds")({
  component: Outlet,
});
