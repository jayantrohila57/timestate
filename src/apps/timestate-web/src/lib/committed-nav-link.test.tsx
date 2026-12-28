import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useRouterState,
} from "@tanstack/react-router";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { Landmark } from "lucide-react";
import { afterEach, describe, expect, it } from "vitest";

import { ShellKit, ShellNavDisclosure } from "@timestate/feature-shell-kit";
import { CommittedNavLink, committedRoutePathname } from "@timestate/feature-url-registry";

afterEach(cleanup);
const group = "/en-IN/banking/bank-accounts";
const leaf = "/en-IN/overview";
function deferred() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { release, promise };
}
function Navigation() {
  const pathname = useRouterState({ select: committedRoutePathname });
  return (
    <ShellKit.Provider compactAt={0} defaultOpen={false}>
      <ShellNavDisclosure
        label="Banking"
        icon={Landmark}
        pinned={pathname === group}
        open={pathname === group}
        onToggle={() => {}}
      >
        <CommittedNavLink
          to="/$locale/banking/bank-accounts"
          params={{ locale: "en-IN" }}
          activePath={group}
        >
          Bank Accounts
        </CommittedNavLink>
      </ShellNavDisclosure>
      <CommittedNavLink to="/$locale/overview" params={{ locale: "en-IN" }} activePath={leaf}>
        Overview
      </CommittedNavLink>
      <Outlet />
    </ShellKit.Provider>
  );
}

describe("committed sidebar highlight", () => {
  it("keeps one active highlight through group→leaf and leaf→group pending transitions", async () => {
    const root = createRootRoute({ component: Navigation });
    let groupGate: ReturnType<typeof deferred> | undefined;
    let leafGate: ReturnType<typeof deferred> | undefined;
    const groupRoute = createRoute({
      getParentRoute: () => root,
      path: "$locale/banking/bank-accounts",
      beforeLoad: () => groupGate?.promise,
      component: () => <p>Bank accounts page</p>,
    });
    const leafRoute = createRoute({
      getParentRoute: () => root,
      path: "$locale/overview",
      beforeLoad: () => leafGate?.promise,
      component: () => <p>Overview page</p>,
    });
    const router = createRouter({
      routeTree: root.addChildren([groupRoute, leafRoute]),
      history: createMemoryHistory({ initialEntries: [group] }),
      defaultPendingMs: 10_000,
    });
    render(<RouterProvider router={router} />);
    await screen.findByText("Bank accounts page");
    const bank = () => screen.getByRole("button", { name: "Banking" });
    const overview = () => screen.getByRole("link", { name: "Overview" });
    const hasBank = () => bank().getAttribute("data-active-child") === "true";
    const hasOverview = () => overview().getAttribute("aria-current") === "page";
    expect([hasBank(), hasOverview()]).toEqual([true, false]);
    leafGate = deferred();
    act(() => {
      void router.navigate({ to: "/$locale/overview", params: { locale: "en-IN" } });
    });
    await waitFor(() => expect(router.state.location.pathname).toBe(leaf));
    expect([hasBank(), hasOverview()]).toEqual([true, false]);
    expect(overview().getAttribute("data-status")).toBeNull();
    await act(async () => leafGate?.release());
    await screen.findByText("Overview page");
    await waitFor(() => expect([hasBank(), hasOverview()]).toEqual([false, true]));
    groupGate = deferred();
    act(() => {
      void router.navigate({ to: "/$locale/banking/bank-accounts", params: { locale: "en-IN" } });
    });
    await waitFor(() => expect(router.state.location.pathname).toBe(group));
    expect([hasBank(), hasOverview()]).toEqual([false, true]);
    await act(async () => groupGate?.release());
    await screen.findByText("Bank accounts page");
    await waitFor(() => expect([hasBank(), hasOverview()]).toEqual([true, false]));
  });
});
