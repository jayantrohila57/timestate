import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createUiActionRegistry,
  matchesCommand,
  type UiAction,
  type UiActionContext,
  UiActionProvider,
  UiCommandPalette,
  useRegisterUiAction,
} from "../../../../feature/action-kit/src/index.js";
import { buildNavigationCommands } from "./navigation-commands.js";

afterEach(cleanup);
const ctx: UiActionContext = {
  actorKey: "synthetic-a",
  routeKey: "library",
  contextKey: "folder",
  permissions: ["read.file"],
};
const base: UiAction = {
  id: "ui.global.upload",
  label: "Open upload",
  keywords: ["import", "document"],
  scope: "global",
  exposure: "searchable",
  run: vi.fn(),
};
const labels = {
  title: "Command search",
  description: "Find navigation and actions",
  placeholder: "Search commands",
  navigation: "Navigation",
  actions: "Actions",
  empty: "No results",
  cancel: "Cancel",
  confirm: "Continue",
  failed: "Failed",
  unavailable: "Unavailable",
  trigger: "Open commands",
  all: "All",
  keyboardHint: "Arrow keys, Enter, Escape",
};
describe("UI action registry", () => {
  it("rejects duplicate and unsafe destructive actions", () => {
    const registry = createUiActionRegistry(ctx);
    registry.register(base);
    expect(() => registry.register(base)).toThrow("Duplicate");
    expect(() => registry.register({ ...base, id: "ui.file.delete", destructive: true })).toThrow(
      "confirmation",
    );
    expect(() =>
      registry.register({
        ...base,
        id: "ui.file.delete",
        destructive: true,
        confirmation: { title: "Delete", description: "Delete this?" },
      }),
    ).toThrow("UI-only");
  });
  it("restricts permission, route/scope, actor and unregister lifecycle", async () => {
    const registry = createUiActionRegistry(ctx);
    const run = vi.fn();
    registry.register({ ...base, permission: "write.file", run });
    expect(registry.list()).toHaveLength(0);
    expect((await registry.request(base.id)).status).toBe("blocked");
    registry.register({ ...base, id: "ui.library.refresh", scope: "route", run });
    const remove = registry.register({ ...base, id: "ui.folder.open", scope: "context", run });
    expect(registry.list()).toHaveLength(2);
    remove();
    expect(registry.list()).toHaveLength(1);
    registry.setContext({ ...ctx, routeKey: "history" });
    expect(registry.list()).toHaveLength(0);
    registry.setContext({ ...ctx, permissions: ["write.file"] });
    expect(registry.list()).toHaveLength(1);
    registry.setContext({ ...ctx, actorKey: "synthetic-b" });
    expect(registry.list()).toHaveLength(0);
    expect(run).not.toHaveBeenCalled();
  });
  it("deduplicates pending, rechecks permission and canRun", async () => {
    const registry = createUiActionRegistry(ctx);
    let release: () => void = () => {};
    const run = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    registry.register({ ...base, permission: "read.file", run });
    const first = registry.request(base.id);
    expect(registry.get(base.id)?.pending).toBe(true);
    expect((await registry.request(base.id)).status).toBe("blocked");
    release();
    expect((await first).status).toBe("completed");
    expect(run).toHaveBeenCalledTimes(1);
    registry.setContext({ ...ctx, permissions: [] });
    expect((await registry.request(base.id)).status).toBe("blocked");
  });
  it("requires fresh single-use confirmation and never runs on request alone", async () => {
    const registry = createUiActionRegistry(ctx);
    const run = vi.fn();
    registry.register({
      ...base,
      run,
      confirmation: { title: "Continue?", description: "Sign out" },
    });
    const first = await registry.request(base.id);
    expect(first.status).toBe("confirmation");
    expect(run).not.toHaveBeenCalled();
    if (first.status !== "confirmation") throw Error("Missing confirmation");
    registry.setContext({ ...ctx, routeKey: "history" });
    expect((await registry.confirm(first.token)).status).toBe("blocked");
    const next = await registry.request(base.id);
    if (next.status !== "confirmation") throw Error("Missing confirmation");
    expect((await registry.confirm(next.token)).status).toBe("completed");
    expect((await registry.confirm(next.token)).status).toBe("blocked");
    expect(run).toHaveBeenCalledTimes(1);
  });
  it("searches aliases and excludes UI-only actions", () => {
    const registry = createUiActionRegistry(ctx);
    registry.register(base);
    registry.register({
      ...base,
      id: "ui.file.delete",
      exposure: "ui-only",
      destructive: true,
      confirmation: { title: "Delete", description: "Delete file" },
    });
    expect(registry.list("searchable")).toHaveLength(1);
    expect(matchesCommand("IMPORT doc", base.label, base.keywords)).toBe(true);
    expect(matchesCommand("private file", base.label, base.keywords)).toBe(false);
  });
  it("constructs role-aware navigation with no unresolved private identifiers", () => {
    let current = { locale: "en-IN", roles: ["owner"] };
    const navigate = vi.fn();
    const commands = buildNavigationCommands(
      current,
      () => current,
      (key) => key,
      navigate,
    );
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.some((item) => item.id === "web.historyDetail")).toBe(false);
    const library = commands.find((item) => item.id === "web.library");
    expect(library).toBeTruthy();
    current = { locale: "en-IN", roles: [] };
    expect(() => library?.run()).toThrow("unavailable");
    expect(navigate).not.toHaveBeenCalled();
  });
  it("Cmd/Ctrl+K opens search; keyboard selects; input and pointer preview never execute", async () => {
    const run = vi.fn();
    const action = { ...base, run };
    function Registration() {
      useRegisterUiAction(action);
      return null;
    }
    render(
      <UiActionProvider context={ctx}>
        <Registration />
        <UiCommandPalette
          navigation={[{ id: "web.home", label: "Home", run: vi.fn() }]}
          labels={labels}
        />
      </UiActionProvider>,
    );
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const input = await screen.findByRole("combobox");
    fireEvent.change(input, { target: { value: "import" } });
    const option = screen.getByRole("option", { name: "Open upload" });
    fireEvent.pointerMove(option);
    expect(run).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
  });

  it("filters groups and requires explicit confirmation from the palette", async () => {
    const run = vi.fn();
    const action = {
      ...base,
      run,
      confirmation: { title: "Sign out?", description: "Continue only if intended" },
    };
    function Registration() {
      useRegisterUiAction(action);
      return null;
    }
    render(
      <UiActionProvider context={ctx}>
        <Registration />
        <UiCommandPalette
          navigation={[{ id: "web.home", label: "Home", run: vi.fn() }]}
          labels={labels}
        />
      </UiActionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open commands" }));
    const input = await screen.findByRole("combobox");
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    expect(screen.queryByRole("option", { name: "Open upload" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.queryByRole("option", { name: "Home" })).toBeNull();
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Sign out?");
    expect(run).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
  });
  it("removes route actions after committed route change and does not index UI-only actions", async () => {
    const run = vi.fn();
    const routeAction = {
      ...base,
      id: "ui.library.refresh" as const,
      scope: "route" as const,
      run,
    };
    const hidden = { ...base, id: "ui.library.remove" as const, exposure: "ui-only" as const };
    function Registration() {
      useRegisterUiAction(routeAction);
      useRegisterUiAction(hidden);
      return null;
    }
    const tree = (context: UiActionContext, show = true) => (
      <UiActionProvider context={context}>
        {show && <Registration />}
        <UiCommandPalette navigation={[]} labels={labels} />
      </UiActionProvider>
    );
    const mounted = render(tree(ctx));
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    await screen.findByRole("combobox");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    mounted.rerender(tree({ ...ctx, routeKey: "history" }, false));
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    expect(run).not.toHaveBeenCalled();
  });
});
