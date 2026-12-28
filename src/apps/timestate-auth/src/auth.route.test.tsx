import type { SessionUser } from "@/lib/auth-api";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useNavAccordion } from "@timestate/feature-shell-kit";
import { routeHref, urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { createAppRouter } from "@/router";

vi.mock("@/lib/auth-api", () => ({
  fetchAuthSession: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}));

import { fetchAuthSession } from "@/lib/auth-api";

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createAppRouter({ queryClient });
  const history = createMemoryHistory({ initialEntries: [path] });
  router.update({ history });

  return {
    queryClient,
    router,
    view: render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}

afterEach(cleanup);

describe("protected account route", () => {
  it("redirects anonymous users to sign-in", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue(null);
    const { router } = renderAt("/en-IN/account");

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/en-IN/sign-in");
    });
  });

  it("renders grouped Personal navigation without exposing the session identifier", async () => {
    const session: SessionUser = { id: "user-1", roles: ["user"] };
    vi.mocked(fetchAuthSession).mockResolvedValue(session);
    const { view } = renderAt("/en-IN/account");

    expect(await view.findByRole("tab", { name: "Overview" })).toBeTruthy();
    expect(screen.queryByText(/user-1/)).toBeNull();
    expect(screen.getByRole("tab", { name: "Profile" })).toBeTruthy();
    expect(urlNavigation.auth.sections.map((section) => section.parent.labelKey)).toContain(
      "AuthSections.security",
    );
    expect(urlNavigation.auth.sections.map((section) => section.parent.labelKey)).toContain(
      "AuthSections.privacyData",
    );
  });

  it("matches every registered personal leaf and existing activity deep link", () => {
    const router = createAppRouter({ queryClient: new QueryClient() });
    router.update({ history: createMemoryHistory() });
    for (const route of urlNavigation.auth.sidebar) {
      const path = routeHref(route, { locale: "en-IN" });
      const match = router.matchRoutes(path).at(-1);
      expect(match?.routeId, path).not.toMatch(/\/\$$/);
      expect(match?.routeId, path).toBeTruthy();
      expect(match?.pathname.replace(/\/$/, ""), path).toBe(path);
    }
    const deep = routeHref(urlRegistry.auth.activityDetail, {
      locale: "en-IN",
      activityId: "example",
    });
    expect(router.matchRoutes(deep).at(-1)?.params).toMatchObject({ activityId: "example" });
  });

  it("keeps the historical Security entry and opens Sessions in its own layout", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({ id: "user-1", roles: ["user"] });
    const { router, view } = renderAt("/en-IN/account/security");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/en-IN/account/security/sessions"),
    );
    expect(
      await within(view.container).findByRole("tab", { name: "Active sessions" }),
    ).toBeTruthy();
    expect(within(view.container).queryByRole("tab", { name: "Overview" })).toBeNull();
  });
});

it("pins the active Account section and allows exactly one preview disclosure", () => {
  const { result, rerender } = renderHook(
    ({ active }: { active: string | undefined }) => useNavAccordion(active),
    { initialProps: { active: "personal" } },
  );
  expect(result.current.preview).toBeUndefined();
  act(() => result.current.toggle("personal"));
  expect(result.current.preview).toBeUndefined();
  act(() => result.current.toggle("security"));
  expect(result.current.preview).toBe("security");
  act(() => result.current.toggle("appearance"));
  expect(result.current.preview).toBe("appearance");
  act(() => result.current.toggle("appearance"));
  expect(result.current.preview).toBeUndefined();
  act(() => result.current.toggle("security"));
  expect(result.current.preview).toBe("security");
  rerender({ active: "security" });
  expect(result.current.preview).toBeUndefined();
  act(() => result.current.toggle("personal"));
  expect(result.current.preview).toBe("personal");
  rerender({ active: "personal" });
  expect(result.current.preview).toBeUndefined();
});
