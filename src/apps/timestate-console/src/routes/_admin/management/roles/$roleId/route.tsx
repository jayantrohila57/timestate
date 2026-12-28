import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/management/roles/$roleId")({ component: Outlet });
