type PathLocation = { pathname: string };
type PresentedMatch = PathLocation & { status: "pending" | "success" | "error" | "notFound" };

/**
 * The router's location changes when navigation starts, well before its native view-transition
 * callback publishes matches. Use the presented page's match during the commit and the last
 * resolved location while a pending boundary is offered. This keeps the old breadcrumb in the
 * old snapshot, with the new breadcrumb rendered in the same React commit as the new page.
 */
export function committedRoutePathname(state: {
  location: PathLocation;
  resolvedLocation?: PathLocation | undefined;
  status: "pending" | "idle";
  matches: readonly PresentedMatch[];
}): string {
  if (state.status === "idle" && state.resolvedLocation) return state.resolvedLocation.pathname;
  if (state.matches.some((match) => match.status === "pending")) {
    return state.resolvedLocation?.pathname ?? state.location.pathname;
  }
  return (
    state.matches.at(-1)?.pathname ?? state.resolvedLocation?.pathname ?? state.location.pathname
  );
}
