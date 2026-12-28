import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/credit-borrowing/secured-loans")({
  component: Outlet,
});
