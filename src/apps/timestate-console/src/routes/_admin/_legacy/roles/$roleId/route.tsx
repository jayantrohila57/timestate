import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/_legacy/roles/$roleId")({ component: Outlet });
