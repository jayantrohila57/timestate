import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  FilterKit,
  ListingKit,
  PaginationKit,
  toOffsetLimit,
  useFilterKit,
} from "./listing-kits.js";

afterEach(cleanup);
function Filters({ apply }: { apply: (value: unknown) => void }) {
  const fields = useFilterKit({ defaultValues: { q: "", status: "" } });
  return (
    <FilterKit.Toolbar
      label="Filters"
      onSubmit={(e) => {
        e.preventDefault();
        apply(fields.values);
      }}
      onReset={() => fields.setValues({ q: "", status: "" })}
      resetLabel="Clear"
      actions={<button type="submit">Apply</button>}
    >
      <FilterKit.Search label="Search filenames" {...fields.bind("q")} />
      <FilterKit.Select
        label="Status"
        options={[{ value: "completed", label: "Complete" }]}
        placeholder="All"
        value={fields.values.status || null}
        onValueChange={(v) => fields.setValue("status", v ?? "")}
      />
    </FilterKit.Toolbar>
  );
}
describe("controlled Field Kit list controls", () => {
  it("binds actual search/menu select fields and clear", async () => {
    const apply = vi.fn();
    render(
      <ListingKit label="History" toolbar={<Filters apply={apply} />}>
        <p>Real records</p>
      </ListingKit>,
    );
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bank" } });
    fireEvent.click(screen.getByRole("button", { name: /Status All/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Complete" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(apply).toHaveBeenCalledWith({ q: "bank", status: "completed" });
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(apply).toHaveBeenLastCalledWith({ q: "", status: "" });
  });
  it("uses the custom Field Kit menu and compact navigation to dispatch real offset/limit changes", async () => {
    const change = vi.fn();
    render(
      <PaginationKit
        state={{ pageIndex: 0, pageSize: 10 }}
        result={{ totalCount: 51 }}
        onChange={change}
        labels={{
          previous: "Previous",
          next: "Next",
          page: "Page",
          pageSize: "Page size",
          go: "Go",
          range: (s, e, t) => `${s}-${e} of ${t}`,
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Previous" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: /Page size 10/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "25" }));
    expect(change).toHaveBeenLastCalledWith({ pageIndex: 0, pageSize: 25 });
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("button", { name: "Go" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Last page" }));
    expect(toOffsetLimit(change.mock.lastCall?.[0])).toEqual({ offset: 50, limit: 10 });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(change).toHaveBeenLastCalledWith({ pageIndex: 1, pageSize: 10 });
  });
});
