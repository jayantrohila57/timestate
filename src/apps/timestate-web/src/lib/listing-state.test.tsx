import type { ColumnDef } from "@tanstack/react-table";

import { cleanup, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { defaultDisplayPreferences } from "@timestate/feature-intl";
import { ShellKit } from "@timestate/feature-shell-kit";
import { importList } from "@timestate/module-upload/client";

import {
  historyColumnFilters,
  historyFilterSearch,
} from "../routes/$locale/_authenticated/library/history/index.js";
import { FilterKit, PaginationKit, toOffsetLimit } from "./listing-kits.js";
import { useServerListing } from "./listing-state.js";

afterEach(cleanup);
type Record = { id: string; label: string };
const rows: Record[] = [
  { id: "last-51", label: "Second" },
  { id: "last-52", label: "First" },
];
const columns: ColumnDef<Record>[] = [{ accessorKey: "label" }];
const labels = {
  first: "First",
  previous: "Previous",
  next: "Next",
  last: "Last",
  page: "Page",
  pageSize: "Size",
  go: "Go",
  range: (s: number, e: number, t: number) => `${s}-${e} of ${t}`,
  unknown: "Total unavailable",
};
describe("Composable server listing", () => {
  it("does not paginate, sort or filter already paginated server rows again", () => {
    const pagination = vi.fn(),
      filters = vi.fn();
    const { result } = renderHook(() =>
      useServerListing({
        data: rows,
        columns,
        getRowId: (row) => row.id,
        total: 52,
        pagination: { state: { pageIndex: 5, pageSize: 10 }, onChange: pagination },
        filters: { state: [{ id: "label", value: "not matching locally" }], onChange: filters },
      }),
    );
    expect(result.current.getRowModel().rows.map((r) => r.original)).toEqual(rows);
    expect(result.current.getPageCount()).toBe(6);
    expect(result.current.getCanNextPage()).toBe(false);
    expect(result.current.getColumn("label")?.getCanSort()).toBe(false);
    expect(result.current.getRowModel().rows[0]?.getCanSelect()).toBe(false);
    result.current.setPageSize(25);
    expect(pagination).toHaveBeenCalledExactlyOnceWith({ pageIndex: 0, pageSize: 25 });
    result.current.setColumnFilters([{ id: "label", value: "another" }]);
    expect(filters).toHaveBeenCalledExactlyOnceWith([{ id: "label", value: "another" }]);
  });
  it("maps only supported History query filters and validates date ordering", () => {
    const valid = {
      q: "invoice",
      status: "completed" as const,
      createdFrom: "2026-12-01",
      createdTo: "2026-12-31",
    };
    expect(historyFilterSearch(historyColumnFilters(valid))).toEqual(valid);
    expect(
      historyFilterSearch([
        { id: "q", value: "  invoice " },
        { id: "createdFrom", value: "2026-12-31" },
        { id: "createdTo", value: "2026-12-01" },
        { id: "unsupported", value: "x" },
      ]),
    ).toEqual({ q: "invoice", status: undefined, createdFrom: undefined, createdTo: undefined });
  });
  it("uses the actual owner-scoped RPC transport contract with exact offset/limit and filters", async () => {
    const scope = {
      actorId: "synthetic-owner",
      preferences: defaultDisplayPreferences("en-IN"),
      config: { apiOrigin: "http://localhost:4001", minimumDurationMs: 0 },
    };
    const filter = historyFilterSearch([
      { id: "q", value: "invoice" },
      { id: "status", value: "completed" },
      { id: "createdFrom", value: "2026-12-01" },
    ]);
    const query = { ...toOffsetLimit({ pageIndex: 2, pageSize: 25 }), ...filter };
    const request = { query, params: {}, body: {} };
    const wireResponse = { items: [], total: 55, offset: 50, limit: 25 };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          json: { status: "success", message: "", data: wireResponse, error: null },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    try {
      expect(await importList.call(scope, request)).toEqual(wireResponse);
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:4001/api/rpc/library/importList",
        expect.objectContaining({
          credentials: "include",
          body: JSON.stringify({
            json: {
              query: {
                offset: 50,
                limit: 25,
                q: "invoice",
                status: "completed",
                createdFrom: "2026-12-01",
              },
              params: {},
              body: {},
            },
          }),
        }),
      );
      expect(importList.key(scope, request)).not.toEqual(
        importList.key({ ...scope, actorId: "other-synthetic-owner" }, request),
      );
      await expect(
        importList.call(scope, { ...request, query: { ...query, limit: 26 } }),
      ).rejects.toThrow("Invalid request");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("composes arbitrary table or grid renderers with independent slots", () => {
    const v = render(
      <ShellKit.List.Root aria-label="List">
        <ShellKit.List.Toolbar>
          <button type="button">Toolbar</button>
        </ShellKit.List.Toolbar>
        <ShellKit.List.Content>
          <table>
            <tbody>
              <tr>
                <td>Actual row</td>
              </tr>
            </tbody>
          </table>
        </ShellKit.List.Content>
        <ShellKit.List.Footer>Footer</ShellKit.List.Footer>
      </ShellKit.List.Root>,
    );
    const root = screen.getByRole("region", { name: "List" });
    expect(root.className).toContain("flex-1");
    expect(root.querySelector('[data-slot="shell-list-toolbar"]')?.className).toContain("shrink-0");
    expect(root.querySelector('[data-slot="shell-list-content"]')?.className).toContain(
      "overflow-auto",
    );
    expect(root.querySelector('[data-slot="shell-list-footer"]')?.className).toContain("shrink-0");
    expect(within(root).getByRole("table")).toBeTruthy();
    v.rerender(
      <ShellKit.List.Root aria-label="List">
        <ShellKit.List.Content>
          <ul className="grid grid-cols-2">
            <li>Grid item</li>
          </ul>
        </ShellKit.List.Content>
      </ShellKit.List.Root>,
    );
    expect(screen.getByRole("listitem")).toBeTruthy();
  });
  it("unknown total is never misrepresented as zero; zero and stale page range are truthful", () => {
    const change = vi.fn();
    const v = render(
      <PaginationKit
        state={{ pageIndex: 0, pageSize: 10 }}
        result={{ totalCount: undefined }}
        onChange={change}
        labels={labels}
      />,
    );
    expect(screen.getByText("Total unavailable")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next" })).toHaveProperty("disabled", true);
    v.rerender(
      <PaginationKit
        state={{ pageIndex: 0, pageSize: 10 }}
        result={{ totalCount: 0 }}
        onChange={change}
        labels={labels}
      />,
    );
    expect(screen.getByText("0-0 of 0")).toBeTruthy();
    v.rerender(
      <PaginationKit
        state={{ pageIndex: 4, pageSize: 10 }}
        result={{ totalCount: 3 }}
        onChange={change}
        labels={labels}
      />,
    );
    expect(screen.getByText("0-0 of 3")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "First" }));
    expect(change).toHaveBeenLastCalledWith({ pageIndex: 0, pageSize: 10 });
    v.rerender(
      <PaginationKit
        state={{ pageIndex: 2, pageSize: 10 }}
        result={{ totalCount: 52 }}
        onChange={change}
        labels={labels}
      />,
    );
    expect(screen.getByText("21-30 of 52")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Last" }));
    expect(change).toHaveBeenLastCalledWith({ pageIndex: 5, pageSize: 10 });
  });
  it("removing an active chip does not submit draft form or other filters", () => {
    const remove = vi.fn(),
      submit = vi.fn();
    render(
      <FilterKit.Toolbar
        label="Filters"
        onSubmit={submit}
        active={
          <FilterKit.Active
            label="Active"
            items={[
              {
                id: "status",
                label: "Status",
                value: "Complete",
                removeLabel: "Remove status",
                onRemove: remove,
              },
            ]}
          />
        }
      >
        <FilterKit.Search label="Search" />
      </FilterKit.Toolbar>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove status" }));
    expect(remove).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
  });
});
