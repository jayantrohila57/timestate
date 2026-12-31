import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { type ReactNode, useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getListScrollEdges, ShellKit } from "@timestate/feature-shell-kit";

import { HistoryDetailSheet } from "./import-history-detail.js";

afterEach(cleanup);
function Scene({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState("invoice");
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <ShellKit.List.Root aria-label="History">
        <ShellKit.List.Toolbar>
          <input
            aria-label="Filter draft"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </ShellKit.List.Toolbar>
        <ShellKit.List.Content>
          <button type="button" ref={trigger} onClick={() => setOpen(true)}>
            Synthetic batch
          </button>
        </ShellKit.List.Content>
        <ShellKit.List.Footer>26–50 of 55</ShellKit.List.Footer>
      </ShellKit.List.Root>
      <HistoryDetailSheet
        open={open}
        onClose={() => setOpen(false)}
        finalFocus={() => trigger.current ?? false}
        direction="ltr"
        title="Import details"
        description="Review imported files"
        closeLabel="Close import details"
      >
        {children}
      </HistoryDetailSheet>
    </>
  );
}
describe("History detail overlay and scroll fade", () => {
  it("opens details without replacing the list, preserves filter and pagination, and closes with Escape or explicit close", async () => {
    render(
      <Scene>
        <p>Actual document details</p>
      </Scene>,
    );
    const row = screen.getByRole("button", { name: "Synthetic batch" });
    const filter = screen.getByRole("textbox", { name: "Filter draft" });
    fireEvent.change(filter, { target: { value: "updated invoice" } });
    row.focus();
    fireEvent.click(row);
    const sheet = await screen.findByRole("dialog", { name: "Import details" });
    expect(within(sheet).getByText("Actual document details")).toBeTruthy();
    expect(filter).toHaveProperty("value", "updated invoice");
    expect(screen.getByText("26–50 of 55")).toBeTruthy();
    fireEvent.keyDown(sheet, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Import details" })).toBeNull(),
    );
    fireEvent.click(row);
    const open = await screen.findByRole("dialog", { name: "Import details" });
    fireEvent.click(within(open).getByRole("button", { name: "Close import details" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Import details" })).toBeNull(),
    );
    expect(filter).toHaveProperty("value", "updated invoice");
  });
  it("edge state is truthful at top, middle, bottom, no overflow and overscroll", () => {
    expect(getListScrollEdges(0, 200, 100)).toEqual({ top: false, bottom: true });
    expect(getListScrollEdges(50, 200, 100)).toEqual({ top: true, bottom: true });
    expect(getListScrollEdges(100, 200, 100)).toEqual({ top: true, bottom: false });
    expect(getListScrollEdges(-20, 200, 100)).toEqual({ top: false, bottom: true });
    expect(getListScrollEdges(30, 100, 100)).toEqual({ top: false, bottom: false });
  });
  it("updates visible nonblocking overlays on scroll without hiding the keyboard focus target", () => {
    const onScroll = vi.fn();
    const v = render(
      <ShellKit.List.Root aria-label="Synthetic">
        <ShellKit.List.Content onScroll={onScroll}>
          <button type="button">Focus target</button>
        </ShellKit.List.Content>
      </ShellKit.List.Root>,
    );
    const viewport = v.container.querySelector('[data-slot="shell-list-content"]') as HTMLElement;
    const top = v.container.querySelector('[data-slot="shell-list-fade-top"]'),
      bottom = v.container.querySelector('[data-slot="shell-list-fade-bottom"]');
    Object.defineProperties(viewport, {
      scrollTop: { value: 45, writable: true },
      scrollHeight: { value: 200 },
      clientHeight: { value: 100 },
    });
    fireEvent.scroll(viewport);
    expect(top?.getAttribute("data-visible")).toBe("true");
    expect(bottom?.getAttribute("data-visible")).toBe("true");
    expect(top?.className).toContain("pointer-events-none");
    expect(bottom?.className).toContain("group-focus-within");
    expect(onScroll).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Focus target" })).toBeTruthy();
  });
});
