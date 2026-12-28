import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/_authenticated/account/activity/$activityId")({
  component: Outlet,
});
