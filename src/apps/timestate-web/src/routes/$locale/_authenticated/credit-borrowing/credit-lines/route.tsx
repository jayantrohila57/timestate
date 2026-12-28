import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/credit-borrowing/credit-lines")({
  component: Outlet,
});
