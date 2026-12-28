import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_public/sign-in")({
  component: Outlet,
});
