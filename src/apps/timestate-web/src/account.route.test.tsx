import type { SessionUser } from "@/lib/auth-api";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MutationFeedbackProvider } from "@timestate/feature-query-kit";
import { useNavAccordion } from "@timestate/feature-shell-kit";
import {
  routeEntries,
  routeHref,
  urlLocales,
  urlNavigation,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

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
        <MutationFeedbackProvider>
          <RouterProvider router={router} />
        </MutationFeedbackProvider>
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
    expect(urlNavigation.web.accountSections.map((section) => section.parent.labelKey)).toContain(
      "AuthSections.security",
    );
    expect(urlNavigation.web.legalPrivacy.map((section) => section.parent.labelKey)).toContain(
      "AuthSections.privacyData",
    );
  });

  it("matches every registered personal leaf and existing activity deep link", () => {
    const router = createAppRouter({ queryClient: new QueryClient() });
    router.update({ history: createMemoryHistory() });
    for (const route of [
      ...urlNavigation.web.personal,
      ...urlNavigation.web.accountSections.flatMap((section) => section.children),
    ]) {
      const path = routeHref(route, { locale: "en-IN" });
      const match = router.matchRoutes(path).at(-1);
      expect(match?.routeId, path).not.toMatch(/\/\$$/);
      expect(match?.routeId, path).toBeTruthy();
      expect(match?.pathname.replace(/\/$/, ""), path).toBe(path);
    }
    const deep = routeHref(urlRegistry.web.accountActivityDetail, {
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

describe("single Web SPA route migration", () => {
  it.each(urlLocales)("matches all canonical pages in %s", (locale) => {
    const router = createAppRouter({ queryClient: new QueryClient() });
    router.update({ history: createMemoryHistory() });
    for (const { id, route } of routeEntries("web")) {
      const href = routeHref(route, { locale, activityId: "sample", uploadId: "sample" });
      const match = router.matchRoutes(href).at(-1);
      expect(match?.routeId, id).not.toMatch(/\/\$$/);
      expect(match?.pathname.replace(/\/$/, "") || "/", id).toBe(href.replace(/\/$/, "") || "/");
    }
  });
  it("renders public sign-in and sign-up without sidebar", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue(null);
    const { view } = renderAt("/en-IN/sign-in");
    expect(await view.findByRole("heading", { name: "Sign in" })).toBeTruthy();
    expect(view.container.querySelector(".app-shell-sidebar")).toBeNull();
    cleanup();
    const signup = renderAt("/en-IN/sign-up");
    expect(await signup.view.findByRole("heading", { name: "Create account" })).toBeTruthy();
    expect(signup.view.container.querySelector(".app-shell-sidebar")).toBeNull();
  });
  it("redirects an authenticated public sign-in to Web Overview", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({ id: "user-1", roles: ["user"] });
    const { router } = renderAt("/en-IN/sign-in");
    await waitFor(() => expect(router.state.location.pathname).toBe("/en-IN/overview"));
  });
  it("uses one Settings header and primary route tabs", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({ id: "user-1", roles: ["user"] });
    const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 1200,
      height: 800,
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 1200,
      bottom: 800,
      toJSON: () => ({}),
    });
    const { view } = renderAt("/en-IN/settings/appearance/theme");
    expect(await view.findByRole("tab", { name: "Appearance" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Language & Region" })).toBeTruthy();
    expect(view.container.querySelectorAll(".app-section-heading")).toHaveLength(1);
    const prefs = view.container.querySelector("[data-slot=shell-sidebar-preferences]");
    expect(prefs?.textContent).toContain("Preferences");
    expect(prefs?.textContent).toContain("Legal & Privacy");
    expect(prefs?.textContent?.indexOf("Preferences")).toBeLessThan(
      prefs?.textContent?.indexOf("Legal & Privacy") ?? 0,
    );
    expect(prefs?.querySelectorAll("a[href*='/settings/appearance']")).toHaveLength(0);
    measure.mockRestore();
  });
  it("renders the anonymous Web landing and its Get Started link", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue(null);
    const { view } = renderAt("/en-IN");
    expect(await view.findByRole("heading", { name: "Timestate" })).toBeTruthy();
    expect(view.getByRole("link", { name: "Get started" }).getAttribute("href")).toBe(
      "/en-IN/sign-in",
    );
    expect(view.container.querySelector(".app-shell-sidebar")).toBeNull();
  });
  it("redirects signed-in visitors from root to Overview", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({ id: "user-1", roles: ["user"] });
    const { router } = renderAt("/en-IN");
    await waitFor(() => expect(router.state.location.pathname).toBe("/en-IN/overview"));
  });
  it("preserves the exact public intro and shell DOM while child routes switch", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue(null);
    const { view, router } = renderAt("/en-IN");
    await view.findByRole("heading", { name: "Timestate" });
    const intro = view.container.querySelector("[data-public-intro]");
    const shell = view.container.querySelector(".app-public-shell");
    expect(intro).toBeTruthy();
    expect(shell).toBeTruthy();
    await act(async () => {
      await router.navigate({
        to: urlRegistry.web.signIn.path,
        params: { locale: "en-IN" },
        search: {},
      });
    });
    await view.findByRole("heading", { name: "Sign in" });
    expect(view.container.querySelector("[data-public-intro]")).toBe(intro);
    expect(view.container.querySelector(".app-public-shell")).toBe(shell);
    await act(async () => {
      await router.navigate({
        to: urlRegistry.web.signUp.path,
        params: { locale: "en-IN" },
        search: {},
      });
    });
    await view.findByRole("heading", { name: "Create account" });
    expect(view.container.querySelector("[data-public-intro]")).toBe(intro);
    expect(view.container.querySelector(".app-public-shell")).toBe(shell);
  });
  it.each(["sign-in", "sign-up"])(
    "shows informative provider toasts without redirect on %s",
    async (mode) => {
      vi.mocked(fetchAuthSession).mockResolvedValue(null);
      const { view, router } = renderAt(`/en-IN/${mode}`);
      const google = await view.findByRole("button", { name: "Continue with Google" });
      const github = view.getByRole("button", { name: "Continue with GitHub" });
      fireEvent.click(google);
      expect(await screen.findByText("Google sign-in is not configured yet.")).toBeTruthy();
      fireEvent.click(github);
      expect(await screen.findByText("GitHub sign-in is not configured yet.")).toBeTruthy();
      expect(router.state.location.pathname).toBe(`/en-IN/${mode}`);
      const viewport = document.querySelector('[data-slot="toast-viewport"]');
      expect(viewport?.getAttribute("data-position")).toBe("top-center");
    },
  );
});
