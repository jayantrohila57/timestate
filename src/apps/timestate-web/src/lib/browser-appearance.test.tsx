import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import { ApplicationShell } from "@timestate/feature-shell-kit";
import { PersonalPreferences } from "@timestate/module-auth/client";

import {
  appearanceKey,
  BrowserAppearanceProvider,
  defaultBrowserAppearance,
  normalizeBrowserAppearance,
  useBrowserAppearance,
} from "./browser-appearance";

const labels = getMessages("en-IN").AuthSections;
function Settings() {
  const { appearance, persistent, updateAppearance } = useBrowserAppearance();
  return (
    <PersonalPreferences
      locale="en-IN"
      theme="light"
      setTheme={() => {}}
      appearance={appearance}
      appearancePersistent={persistent}
      onAppearanceChange={updateAppearance}
    />
  );
}
function ShellSettings() {
  const { appearance, updateAppearance } = useBrowserAppearance();
  return (
    <ApplicationShell
      brand="Test"
      title="Preferences"
      navigation={<span>Navigation</span>}
      backNavigation={{
        fallbackHref: "/",
        isTrustedHref: () => false,
        trustedHref: () => undefined,
        isSameAppHref: () => false,
        onLocalFallback: () => {},
      }}
      signingOut={false}
      onSignOut={() => {}}
      sidebarOpen={appearance.sidebarOpen}
      onSidebarOpenChange={(sidebarOpen) => updateAppearance({ sidebarOpen })}
    >
      <Settings />
    </ApplicationShell>
  );
}
function Host({ actorId = "a" }: { actorId?: string }) {
  return (
    <BrowserAppearanceProvider actorId={actorId}>
      <Settings />
    </BrowserAppearanceProvider>
  );
}
function select(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}
function selected(label: string) {
  return screen.getByRole("button", { name: label }).getAttribute("aria-pressed");
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
describe("browser appearance preferences", () => {
  it("changes real root appearance attributes, sidebar preference and persists across remount", () => {
    const first = render(<Host />);
    expect(selected(labels.densityCompact)).toBe("true");
    select(labels.densityComfortable);
    select(labels.sidebarCollapsed);
    select("125%");
    expect(document.documentElement.getAttribute("data-timestate-density")).toBe("comfortable");
    expect(document.documentElement.getAttribute("data-timestate-zoom")).toBe("125");
    expect(JSON.parse(localStorage.getItem(appearanceKey("a")) ?? "null")).toEqual({
      density: "comfortable",
      sidebarOpen: false,
      zoom: 125,
    });
    first.unmount();
    expect(document.documentElement.getAttribute("data-timestate-density")).toBeNull();
    expect(document.documentElement.getAttribute("data-timestate-zoom")).toBeNull();
    render(<Host />);
    expect(selected(labels.densityComfortable)).toBe("true");
    expect(selected(labels.sidebarCollapsed)).toBe("true");
    expect(selected("125%")).toBe("true");
  });
  it("isolates actors and resets only the layout values", () => {
    const view = render(<Host actorId="a" />);
    select("110%");
    view.rerender(<Host actorId="b" />);
    expect(selected("100%")).toBe("true");
    select(labels.sidebarCollapsed);
    view.rerender(<Host actorId="a" />);
    expect(selected("110%")).toBe("true");
    expect(selected(labels.sidebarExpanded)).toBe("true");
    select(labels.appearanceReset);
    expect(JSON.parse(localStorage.getItem(appearanceKey("a")) ?? "null")).toEqual(
      defaultBrowserAppearance,
    );
    expect(JSON.parse(localStorage.getItem(appearanceKey("b")) ?? "null")).toEqual({
      ...defaultBrowserAppearance,
      sidebarOpen: false,
    });
  });
  it("updates the real desktop sidebar from Settings and syncs the existing sidebar collapse control", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
      top: 0,
      right: 1200,
      bottom: 800,
      left: 0,
      toJSON: () => ({}),
    });
    const { container } = render(
      <BrowserAppearanceProvider actorId="a">
        <ShellSettings />
      </BrowserAppearanceProvider>,
    );
    const sidebar = () => container.querySelector('[data-slot="shell-sidebar"]');
    expect(sidebar()?.getAttribute("data-state")).toBe("expanded");
    select(labels.sidebarCollapsed);
    expect(sidebar()?.getAttribute("data-state")).toBe("collapsed");
    const toggle = container.querySelector('[data-slot="shell-brand-toggle"]');
    if (!toggle) throw new Error("Expected desktop collapse control");
    fireEvent.click(toggle);
    expect(sidebar()?.getAttribute("data-state")).toBe("expanded");
    expect(selected(labels.sidebarExpanded)).toBe("true");
  });
  it("recovers safely from malformed settings and synchronizes only the current actor across tabs", () => {
    expect(
      normalizeBrowserAppearance({ density: "bad", zoom: 10000, sidebarOpen: "false" }),
    ).toEqual(defaultBrowserAppearance);
    localStorage.setItem(appearanceKey("a"), "not-json");
    render(<Host />);
    expect(selected(labels.densityCompact)).toBe("true");
    const value = JSON.stringify({ ...defaultBrowserAppearance, density: "comfortable" });
    localStorage.setItem(appearanceKey("b"), value);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", { key: appearanceKey("b"), newValue: value }),
      ),
    );
    expect(selected(labels.densityCompact)).toBe("true");
    localStorage.setItem(appearanceKey("a"), value);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", { key: appearanceKey("a"), newValue: value }),
      ),
    );
    expect(selected(labels.densityComfortable)).toBe("true");
  });
  it("keeps functional in-memory layout when persistence fails and reports the limitation", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("unavailable");
    });
    render(<Host />);
    select(labels.densityComfortable);
    select("110%");
    expect(selected(labels.densityComfortable)).toBe("true");
    expect(selected("110%")).toBe("true");
    expect(screen.getByText(labels.appearanceSessionOnly)).toBeTruthy();
  });
});
