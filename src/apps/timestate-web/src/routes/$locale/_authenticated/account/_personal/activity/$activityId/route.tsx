import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/$locale/_authenticated/account/_personal/activity/$activityId",
)({
  component: Outlet,
});
