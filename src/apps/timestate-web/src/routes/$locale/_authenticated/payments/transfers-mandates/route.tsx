import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/payments/transfers-mandates")({
  component: Outlet,
});
