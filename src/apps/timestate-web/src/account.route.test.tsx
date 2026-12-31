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
import { createTranslator } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import { MutationFeedbackProvider } from "@timestate/feature-query-kit";
import { createSettingsDialogStore, useNavAccordion } from "@timestate/feature-shell-kit";
import {
  accountDeletion,
  aiPreference,
  aiUsage,
  authProviders,
  browserAccess,
  connectedAccounts,
  deviceAuthorizations,
  mcpOverview,
  personalSessionList,
} from "@timestate/module-auth/client";
import { fileStorageQuota } from "@timestate/module-file/client";
import {
  isProtectedReturnPath,
  legalSupportGroups,
  matchUrlRoute,
  routeEntries,
  routeHref,
  settingsDialogGroups,
  settingsDialogItems,
  urlLocales,
  urlRegistry,
} from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";
import { resolveLegacyWebHref } from "@/lib/section-routing";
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
  const providerKey = authProviders.key(authScope("en-IN"), { query: {}, params: {}, body: {} });
  queryClient.setQueryDefaults(providerKey, { staleTime: Infinity });
  queryClient.setQueryData(providerKey, { google: false, github: false, magicLink: false });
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

describe("modal-only account and settings", () => {
  it.each(urlLocales)(
    "localizes all Settings item labels, titles, descriptions, and shell counts in %s",
    (locale) => {
      const errors: string[] = [];
      const t = createTranslator({
        locale,
        messages: getMessages(locale),
        onError: (error) => errors.push(error.message),
      });
      for (const group of legalSupportGroups) {
        expect(t(group.labelKey)).not.toBe(group.labelKey);
        for (const leaf of group.children) {
          expect(t(leaf.labelKey)).not.toBe(leaf.labelKey);
          expect(t(leaf.descriptionKey)).not.toBe(leaf.descriptionKey);
        }
      }
      for (const group of settingsDialogGroups) {
        expect(t(group.labelKey)).not.toBe(group.labelKey);
        for (const leaf of group.children) {
          expect(t(leaf.labelKey)).not.toBe(leaf.labelKey);
          expect(t(leaf.titleKey)).not.toBe(leaf.titleKey);
          expect(t(leaf.descriptionKey)).not.toBe(leaf.descriptionKey);
        }
      }
      for (const count of [0, 1, 2, 1000]) {
        for (const key of [
          "Shell.itemCount",
          "Shell.unreadCount",
          "Web.explorer.itemCount",
        ] as const) {
          const value = t(key, { count });
          expect(value).not.toBe(key);
          expect(value).toContain(new Intl.NumberFormat(locale).format(count));
        }
      }
      expect(errors).toEqual([]);
    },
  );
  it("rejects every retired route and obsolete alias in all four locales", () => {
    const router = createAppRouter({ queryClient: new QueryClient() });
    router.update({ history: createMemoryHistory() });
    const retired = [
      "account",
      "account/profile",
      "account/activity",
      "account/activity/sample",
      "account/notifications",
      "account/security",
      "account/security/sessions",
      "account/security/password",
      "account/security/connected-accounts",
      "account/security/device-authorization",
      "account/security/permissions",
      "settings",
      "settings/appearance",
      "settings/appearance/theme",
      "settings/appearance/density",
      "settings/appearance/sidebar",
      "settings/appearance/zoom",
      "settings/language-region",
      "settings/language-region/language",
      "settings/language-region/region",
      "settings/language-region/currency",
      "settings/language-region/date-time",
      "settings/language-region/numbers",
      "legal-privacy/help-support",
      "legal-privacy/help-support/overview",
      "legal-privacy/help-support/support-tickets",
      "legal-privacy/privacy-data",
      "legal-privacy/privacy-data/consents",
      "legal-privacy/privacy-data/legal-acceptance",
      "legal-privacy/privacy-data/data-export",
      "legal-privacy/privacy-data/account-deletion",
      "library/storage",
      "library/activity",
      "storage",
      "activity",
      "activity/sample",
      "file-management/activity",
      "file-management/storage",
      "help-support",
      "legal-privacy",
      "library/settings",
      "library/settings/categories",
      "library/settings/tags",
      "file-management/settings",
      "file-management/settings/categories",
      "file-management/settings/tags",
    ];
    for (const locale of urlLocales)
      for (const path of retired) {
        const href = `/${locale}/${path}`;
        expect(matchUrlRoute("web", href), href).toBeUndefined();
        expect(isProtectedReturnPath("web", href), href).toBe(false);
        expect(
          resolveLegacyWebHref({ pathname: href, searchStr: "", hash: "" }, locale),
          href,
        ).toBeUndefined();
        expect(router.matchRoutes(href).at(-1)?.routeId, href).toMatch(/\/\$$/);
      }
    expect(routeEntries("web")).toHaveLength(42);
    expect(routeEntries("web").filter(({ route }) => route.access === "session")).toHaveLength(37);
    for (const locale of urlLocales) {
      const privacy = routeHref(urlRegistry.web.privacy, { locale });
      expect(matchUrlRoute("web", privacy)?.id).toBe("web.privacy");
      expect(isProtectedReturnPath("web", privacy)).toBe(false);
      expect(router.matchRoutes(privacy).at(-1)?.routeId).toBe("/$locale/_public/privacy");
      const href = `/${locale}/notifications`;
      expect(matchUrlRoute("web", href)?.id).toBe("web.notifications");
      expect(isProtectedReturnPath("web", href)).toBe(true);
      expect(router.matchRoutes(href).at(-1)?.routeId).toBe(
        "/$locale/_authenticated/notifications",
      );
    }
    const leaves = settingsDialogGroups.flatMap((group) => [...group.children]);
    expect(leaves).toHaveLength(17);
    expect(new Set(leaves.map((leaf) => leaf.id)).size).toBe(17);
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
    expect(view.queryByLabelText("Password")).toBeNull();
    expect(view.getByRole("button", { name: "Send magic link" })).toBeTruthy();
    cleanup();
    const signup = renderAt("/en-IN/sign-up");
    expect(await signup.view.findByRole("heading", { name: "Create account" })).toBeTruthy();
    expect(signup.view.container.querySelector(".app-shell-sidebar")).toBeNull();
    expect(signup.view.queryByLabelText("Password")).toBeNull();
  });
  it("redirects an authenticated public sign-in to Web Overview", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({ id: "user-1", roles: ["user"] });
    const { router } = renderAt("/en-IN/sign-in");
    await waitFor(() => expect(router.state.location.pathname).toBe("/en-IN/overview"));
  });
  it("uses the Settings modal-only navigation", async () => {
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
    const { view } = renderAt("/en-IN/overview");
    expect(await view.findByRole("button", { name: "Settings" })).toBeTruthy();
    const prefs = view.container.querySelector("[data-slot=shell-sidebar-preferences]");
    expect(prefs?.textContent).toContain("Legal & Settings");
    expect(prefs?.textContent).toContain("Legal & Support");
    expect(
      within(prefs as HTMLElement).getByRole("button", { name: "Legal & Support" }),
    ).toBeTruthy();
    expect(prefs?.querySelectorAll("a[href*='/settings/appearance']")).toHaveLength(0);
    measure.mockRestore();
  });
  it("opens the same Legal & Support dialog in the public shell without exposing account settings", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue(null);
    const { view, router } = renderAt("/en-IN");
    const legal = await view.findByRole("button", { name: "Legal & Support" });
    const parent = view.container.querySelector("[data-public-intro-footer]");
    fireEvent.click(legal);
    const dialog = await screen.findByRole("dialog", { name: "Legal & Support" });
    expect(dialog.querySelector('[data-slot="shell-sidebar"]')).toBeTruthy();
    expect(dialog.querySelectorAll('[data-slot="shell-sidebar"] button')).toHaveLength(6);
    fireEvent.click(within(dialog).getByRole("button", { name: "FAQs" }));
    expect(dialog.querySelector('[data-slot="workspace-dialog-page-title"]')?.textContent).toBe(
      "FAQs",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Privacy Policy" }));
    expect(dialog.querySelector('[data-slot="workspace-dialog-page-title"]')?.textContent).toBe(
      "Privacy Policy",
    );
    expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull();
    expect(router.state.location.pathname).toBe("/en-IN");
    await act(async () => {
      await router.navigate({ to: urlRegistry.web.signIn.path, params: { locale: "en-IN" } });
    });
    expect(view.container.querySelector("[data-public-intro-footer]")).toBe(parent);
    expect(screen.getByRole("dialog", { name: "Legal & Support" })).toBe(dialog);
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Legal & Support" })).toBeNull(),
    );
    expect(router.state.location.pathname).toBe("/en-IN/sign-in");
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
  it("opens and closes the workspace settings dialog without navigating", async () => {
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
    try {
      const { view, router } = renderAt("/en-IN/overview");
      const settings = await view.findByRole("button", { name: "Settings" });
      const before = router.state.location.href;
      settings.focus();
      fireEvent.click(settings);
      const dialog = await screen.findByRole("dialog", { name: "Settings" });
      expect(dialog).toBeTruthy();
      expect(settings.getAttribute("aria-expanded")).toBe("true");
      expect(router.state.location.href).toBe(before);
      expect(within(dialog).getByRole("button", { name: "Close settings" })).toBeTruthy();
      expect(dialog.querySelector("[data-slot=shell-sidebar][data-variant=inset]")).toBeTruthy();
      expect(dialog.querySelector("[data-slot=shell-inset][data-variant=inset]")).toBeTruthy();
      expect(dialog.querySelector("[data-slot=dialog-title]")?.classList.contains("sr-only")).toBe(
        false,
      );
      fireEvent.keyDown(dialog, { key: "Escape" });
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull());
      expect(settings.getAttribute("aria-expanded")).toBe("false");
      expect(router.state.location.href).toBe(before);
    } finally {
      measure.mockRestore();
    }
  });
  it("scopes Settings open and close state to a single authenticated store", () => {
    const first = createSettingsDialogStore(),
      second = createSettingsDialogStore();
    first.getState().openSettings("overview");
    expect(first.getState().selected).toBe("profile");
    expect(first.getState().dialog).toBe("settings");
    first.getState().openHelp("cookies");
    expect(first.getState().helpSelected).toBe("cookies");
    expect(first.getState().dialog).toBe("help");
    first.getState().closeSettings();
    expect(first.getState().dialog).toBe("help");
    first.getState().closeHelp();
    expect(second.getState().dialog).toBeNull();
    first.getState().closeSettings();
    expect(first.getState().dialog).toBeNull();
  });
  it("keeps one Settings dialog mounted across authenticated route switches", async () => {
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
    try {
      const { view, router, queryClient } = renderAt("/en-IN/overview");
      const scope = authScope("en-IN", "user-1");
      const input = { query: {}, params: {}, body: {} };
      const timestamp = "2026-01-01T00:00:00.000Z";
      const securityFixtures = [
        [
          accountDeletion.key(scope, input),
          {
            request: null,
            freshSession: false,
            erasureAvailable: false,
            inventory: {
              fileRecords: 2,
              folderRecords: 3,
              uploadRecords: 1,
              uploadChunkRecords: 1,
            },
          },
        ],
        [
          connectedAccounts.key(scope, input),
          [{ provider: "google", connectedAt: timestamp, updatedAt: timestamp }],
        ],
        [
          deviceAuthorizations.key(scope, input),
          [
            {
              id: "synthetic-consent",
              name: "Synthetic MCP client",
              status: "approved",
              scopes: ["mcp:read"],
              createdAt: timestamp,
              updatedAt: timestamp,
              lastUsedAt: null,
              expiresAt: null,
            },
          ],
        ],
        [
          mcpOverview.key(scope, input),
          {
            endpoint: "http://localhost:4001/api/mcp",
            available: true,
            scopes: ["mcp:read", "mcp:write", "mcp:admin"],
            mode: "local-only",
          },
        ],
        [
          browserAccess.key(scope, input),
          { sessionCount: 2, otherSessionCount: 1, physicalDeviceRegistrationAvailable: false },
        ],
        [
          personalSessionList.key(scope, input),
          [
            {
              id: "current",
              current: true,
              userAgent: "Chrome",
              ipAddress: null,
              createdAt: timestamp,
              updatedAt: timestamp,
              expiresAt: timestamp,
            },
          ],
        ],
      ] as const;
      for (const [key, data] of securityFixtures) {
        queryClient.setQueryDefaults(key, { staleTime: Infinity });
        queryClient.setQueryData(key, data);
      }
      queryClient.setQueryData(authProviders.key(authScope("en-IN"), input), {
        google: true,
        github: true,
        magicLink: false,
      });
      const preferenceKey = aiPreference.key(scope, input),
        usageKey = aiUsage.key(scope, input),
        storageKey = fileStorageQuota.key(scope, input);
      for (const key of [preferenceKey, usageKey, storageKey])
        queryClient.setQueryDefaults(key, { staleTime: Infinity });
      queryClient.setQueryData(preferenceKey, {
        enabled: true,
        provider: "ollama",
        development: true,
        credentials: [],
        availability: { ollama: true, google: true, gateway: true },
      });
      queryClient.setQueryData(usageKey, {
        period: "all_time",
        calls: 1,
        successful: 1,
        failed: 0,
        pending: 0,
        inputTokens: null,
        outputTokens: null,
        embeddingTokens: 5,
        knownTokenCalls: 1,
        unknownTokenCalls: 0,
        elapsedMs: 10,
        allowanceTokens: 2000000,
        chargedTokens: 5,
        reservedTokens: 0,
        remainingTokens: 1999995,
        byModule: [],
        byModelPurpose: [],
        byModel: [],
        byOperation: [
          {
            operation: "embedding",
            calls: 1,
            inputTokens: null,
            outputTokens: null,
            embeddingTokens: 5,
            chargedTokens: 5,
            reservedTokens: 0,
          },
        ],
      });
      queryClient.setQueryData(storageKey, {
        limitBytes: 512000000,
        usedBytes: 1000,
        reservedBytes: 0,
        remainingBytes: 511999000,
        segments: [{ id: "uncategorized", bytes: 1000, count: 1 }],
        typeSegments: [{ id: "pdf", bytes: 1000, count: 1 }],
      });
      const trigger = await view.findByRole("button", { name: "Settings" });
      fireEvent.click(trigger);
      const dialog = await screen.findByRole("dialog", { name: "Settings" });
      await act(async () => {
        await router.navigate({ to: urlRegistry.web.history.path, params: { locale: "en-IN" } });
      });
      expect(router.state.location.pathname).toBe("/en-IN/library/history");
      expect(screen.getByRole("dialog", { name: "Settings" })).toBe(dialog);
      expect(document.querySelectorAll("[data-workspace-dialog-shell=true]")).toHaveLength(1);
      expect(dialog.querySelectorAll("[data-settings-card]")).toHaveLength(1);
      expect(
        Array.from(
          dialog.querySelectorAll('[data-slot="workspace-dialog-nav-group"] h3'),
          (heading) => heading.textContent,
        ),
      ).toEqual(["Account", "Security", "Preferences", "MCP", "AI & Usage"]);
      expect(
        dialog.querySelectorAll('[data-slot="workspace-dialog-nav-group"] button'),
      ).toHaveLength(17);
      expect(within(dialog).getByRole("button", { name: "Activity" })).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Notifications" })).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Profile" })).toBeTruthy();
      expect(within(dialog).queryByRole("button", { name: "Overview" })).toBeNull();
      expect(within(dialog).queryByRole("button", { name: "Permissions" })).toBeNull();
      expect(dialog.querySelector("[data-settings-card]")?.getAttribute("data-settings-card")).toBe(
        "profile",
      );
      expect(
        dialog.querySelector('[data-slot="workspace-dialog-nav-group"][aria-label="Preferences"]')
          ?.textContent,
      ).toContain("Notifications");
      fireEvent.click(within(dialog).getByRole("button", { name: "Preferences" }));
      expect(dialog.querySelector("[data-settings-card]")?.getAttribute("data-settings-card")).toBe(
        "preferences",
      );
      expect(
        dialog.querySelectorAll('[data-settings-card] [data-slot="form-section"]'),
      ).toHaveLength(4);
      expect(within(dialog).queryByRole("switch", { name: "Enable AI" })).toBeNull();
      expect(dialog.querySelectorAll('[data-settings-card] [data-slot="card"]')).toHaveLength(0);
      expect(within(dialog).queryByText("Coming soon")).toBeNull();
      expect(
        within(dialog).getByRole("button", { name: "Compact" }).getAttribute("aria-pressed"),
      ).toBe("true");
      const aiGroup = dialog.querySelector<HTMLElement>(
        '[data-slot="workspace-dialog-nav-group"][aria-label="AI & Usage"]',
      );
      expect(aiGroup).toBeTruthy();
      expect(Array.from(aiGroup?.querySelectorAll("button") ?? [], (b) => b.textContent)).toEqual([
        "AI Settings",
        "Usage",
        "Storage",
      ]);
      fireEvent.click(within(dialog).getByRole("button", { name: "AI Settings" }));
      expect(dialog.querySelector("[data-settings-card]")?.getAttribute("data-settings-card")).toBe(
        "aiSettings",
      );
      expect(
        within(dialog).getByRole("switch", { name: "Enable AI" }).getAttribute("aria-checked"),
      ).toBe("true");
      fireEvent.click(within(dialog).getByRole("button", { name: /^AI provider / }));
      expect(await screen.findByRole("menuitemradio", { name: "Google Gemini" })).toBeTruthy();
      expect(screen.getByRole("menuitemradio", { name: "Vercel AI Gateway" })).toBeTruthy();
      fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
      fireEvent.click(within(dialog).getByRole("button", { name: "Language & Region" }));
      expect(
        dialog.querySelectorAll('[data-settings-card] [data-slot="form-section"]'),
      ).toHaveLength(1);
      expect(within(dialog).getByTitle("Time zone")).toBeTruthy();
      expect(dialog.querySelectorAll('[data-settings-card] [data-slot="card"]')).toHaveLength(0);
      fireEvent.click(within(dialog).getByRole("button", { name: "Currency & Formats" }));
      expect(
        dialog.querySelectorAll('[data-settings-card] [data-slot="form-section"]'),
      ).toHaveLength(3);
      expect(dialog.querySelectorAll('[data-settings-card] [data-slot="card"]')).toHaveLength(0);
      expect(within(dialog).queryByRole("tab")).toBeNull();
      expect(dialog.querySelectorAll('button[aria-current="true"]')).toHaveLength(1);
      fireEvent.click(within(dialog).getByRole("button", { name: "Privacy & Data" }));
      expect(
        dialog.querySelectorAll('[data-settings-card] [data-slot="form-section"]'),
      ).toHaveLength(3);
      expect(within(dialog).getAllByText("Coming soon")).toHaveLength(1);
      expect(within(dialog).getByRole("button", { name: "Export account details" })).toBeTruthy();
      expect(within(dialog).getByText("MCP app consents")).toBeTruthy();
      fireEvent.click(within(dialog).getByRole("button", { name: "Connected accounts" }));
      expect(dialog.querySelector("[data-security-connections]")).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Connect" })).toBeTruthy();
      expect(
        (within(dialog).getByRole("button", { name: "Disconnect" }) as HTMLButtonElement).disabled,
      ).toBe(true);
      fireEvent.click(within(dialog).getByRole("button", { name: "Device authorization" }));
      expect(dialog.querySelector("[data-security-device-access]")).toBeTruthy();
      fireEvent.click(within(dialog).getByRole("button", { name: "View MCP applications" }));
      expect(dialog.querySelector("[data-security-mcp-apps]")).toBeTruthy();
      expect(within(dialog).getByText("Synthetic MCP client")).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Revoke access" })).toBeTruthy();
      fireEvent.click(within(dialog).getByRole("button", { name: "MCP overview" }));
      expect(within(dialog).getByText("http://localhost:4001/api/mcp")).toBeTruthy();
      expect(dialog.className).toContain("w-[min(68rem,calc(100vw-2rem))]");
      fireEvent.click(within(dialog).getByRole("button", { name: "Account Deletion" }));
      expect(dialog.querySelector('[data-slot="workspace-dialog-page-title"]')?.textContent).toBe(
        "Account Deletion",
      );
      expect(dialog.querySelector("[data-settings-card]")?.getAttribute("data-settings-card")).toBe(
        "accountDeletion",
      );
      expect(within(dialog).getByText("Automatic erasure unavailable")).toBeTruthy();
      expect(within(dialog).getByText("No active request")).toBeTruthy();
      expect(
        (
          within(dialog).getByRole("button", {
            name: "Request account deletion",
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(true);
      fireEvent.click(within(dialog).getByRole("button", { name: "Usage" }));
      expect(within(dialog).getByRole("meter", { name: "Token allowance" })).toBeTruthy();
      expect(dialog.querySelector("[data-settings-card]")?.getAttribute("data-settings-card")).toBe(
        "usage",
      );
      fireEvent.click(within(dialog).getByRole("button", { name: "Storage" }));
      expect(within(dialog).getByRole("meter", { name: "Storage allowance" })).toBeTruthy();
      fireEvent.click(within(dialog).getByRole("button", { name: "Sign-in methods" }));
      expect(dialog.querySelector("[data-settings-card]")?.getAttribute("data-settings-card")).toBe(
        settingsDialogItems.password.id,
      );
      expect(dialog.querySelectorAll("[data-settings-card]")).toHaveLength(1);
      expect(dialog.querySelector("[data-security-methods]")).toBeTruthy();
      expect(within(dialog).getByText("Unavailable")).toBeTruthy();
      expect(dialog.querySelectorAll('[data-settings-card] [data-slot="card"]')).toHaveLength(0);
      const viewport = dialog.querySelector<HTMLElement>(
        '[data-slot="workspace-dialog-content"] [data-slot="scroll-area-viewport"]',
      );
      expect(viewport?.style.overflowX).toBe("hidden");
      expect(viewport?.style.overflowY).toBe("auto");
      expect(router.state.location.pathname).toBe("/en-IN/library/history");
      fireEvent.keyDown(dialog, { key: "Escape" });
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull());
      expect(router.state.location.pathname).toBe("/en-IN/library/history");
      fireEvent.click(view.getByRole("button", { name: "Legal & Support" }));
      const help = await screen.findByRole("dialog", { name: "Legal & Support" });
      expect(help.querySelector('[data-slot="shell-sidebar"]')).toBeTruthy();
      expect(help.querySelectorAll('[data-slot="shell-sidebar"] button')).toHaveLength(6);
      fireEvent.click(within(help).getByRole("button", { name: "Contact Support" }));
      expect(help.querySelector('[data-slot="workspace-dialog-page-title"]')?.textContent).toBe(
        "Contact Support",
      );
      expect(help.querySelector('[data-slot="workspace-dialog-content"]')).toBeTruthy();
      expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull();
      fireEvent.keyDown(help, { key: "Escape" });
      await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "Legal & Support" })).toBeNull(),
      );
      expect(router.state.location.pathname).toBe("/en-IN/library/history");
    } finally {
      measure.mockRestore();
    }
  });
});
