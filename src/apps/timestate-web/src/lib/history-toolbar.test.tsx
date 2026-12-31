import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildIntlConfigForPreferences, buildUseIntlProviderProps } from "@timestate/feature-intl";

import { HistoryToolbar } from "../routes/$locale/_authenticated/library/history/index.js";

afterEach(cleanup);
function fixture(search: Parameters<typeof HistoryToolbar>[0]["search"] = {}) {
  const props = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale: "en-IN" }));
  const apply = vi.fn(),
    refresh = vi.fn();
  render(
    <IntlProvider
      locale={props.locale}
      messages={props.messages}
      timeZone={props.timeZone}
      formats={props.formats}
    >
      <HistoryToolbar search={search} onApply={apply} onRefresh={refresh} refreshing={false} />
    </IntlProvider>,
  );
  return { apply, refresh };
}
describe("Compact History filter toolbar", () => {
  it("keeps advanced controls off the toolbar, submits search without fabricated filters", () => {
    const { apply, refresh } = fixture();
    expect(screen.queryByRole("textbox", { name: "From (UTC)" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("group", { name: "Active filters" })).toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "invoice" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      q: "invoice",
      status: undefined,
      createdFrom: undefined,
      createdTo: undefined,
    });
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(refresh).toHaveBeenCalledOnce();
  });
  it("adds just the selected supported status filter via real FieldKit choice plugins", async () => {
    const { apply } = fixture();
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    const popup = await screen.findByRole("dialog");
    expect(within(popup).queryByRole("textbox", { name: "From (UTC)" })).toBeNull();
    fireEvent.click(within(popup).getByRole("button", { name: /Filter field Choose a field/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Status" }));
    fireEvent.click(within(popup).getByRole("button", { name: /Status All statuses/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Completed" }));
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(within(popup).getByRole("button", { name: "Apply" }));
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      q: undefined,
      status: "completed",
      createdFrom: undefined,
      createdTo: undefined,
    });
  });
  it("edits a committed date chip, validates real ISO dates and other committed bounds", async () => {
    const { apply } = fixture({
      q: "statement",
      createdFrom: "2026-12-01",
      createdTo: "2026-12-05",
    });
    fireEvent.click(screen.getByRole("button", { name: "Edit To (UTC) filter" }));
    const popup = await screen.findByRole("dialog");
    const input = within(popup).getByRole("textbox", { name: "To (UTC)" });
    fireEvent.change(input, { target: { value: "2026-11-30" } });
    expect(within(popup).getByRole("button", { name: "Apply" })).toHaveProperty("disabled", true);
    fireEvent.change(input, { target: { value: "2026-12-32" } });
    expect(within(popup).getByRole("button", { name: "Apply" })).toHaveProperty("disabled", true);
    fireEvent.change(input, { target: { value: "2026-12-31" } });
    fireEvent.click(within(popup).getByRole("button", { name: "Apply" }));
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      q: "statement",
      status: undefined,
      createdFrom: "2026-12-01",
      createdTo: "2026-12-31",
    });
  });
  it("active chips represent only committed search state and remove exactly that field", () => {
    const { apply } = fixture({ q: "invoice", status: "completed", createdFrom: "2026-12-01" });
    fireEvent.click(screen.getByRole("button", { name: "Remove Status filter" }));
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      q: "invoice",
      status: undefined,
      createdFrom: "2026-12-01",
      createdTo: undefined,
    });
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(apply).toHaveBeenLastCalledWith({
      q: undefined,
      status: undefined,
      createdFrom: undefined,
      createdTo: undefined,
    });
  });
});
