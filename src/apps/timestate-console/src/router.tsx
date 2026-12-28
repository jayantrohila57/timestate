import type { RouterContext } from "@/router-context";

import { createRouter } from "@tanstack/react-router";

import { shellViewTransitionOptions } from "@timestate/feature-shell-kit";
import { appBasepath } from "@timestate/packages-config/auth-redirect";

import { env } from "@/env";
import { RouteError, RouteNotFound, RoutePending } from "@/lib/route-states";
import { routeTree } from "./routeTree.gen";

export function createAppRouter(context: RouterContext) {
  return createRouter({
    routeTree,
    basepath: appBasepath("console", env.VITE_GATEWAY_ORIGIN),
    context,
    notFoundMode: "fuzzy",
    defaultViewTransition: shellViewTransitionOptions(),
    defaultErrorComponent: RouteError,
    defaultPendingComponent: RoutePending,
    defaultNotFoundComponent: RouteNotFound,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}
