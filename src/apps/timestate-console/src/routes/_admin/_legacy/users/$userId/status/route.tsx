import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin/_legacy/users/$userId/status")({ component: Outlet });
