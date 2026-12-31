import type { QueryScope } from "@timestate/feature-query-kit";
import type { ReactNode } from "react";

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildIntlConfigForPreferences, buildUseIntlProviderProps } from "@timestate/feature-intl";
import { categories } from "@timestate/module-category/client";

import {
  canSaveTagName,
  LibraryFileTaxonomy,
  LibraryTagManager,
  TagAssignmentEditor,
  tagAssignmentLimit,
} from "./library-taxonomy.js";

const m = vi.hoisted(() => ({
  category: vi.fn(),
  assign: vi.fn(),
  create: vi.fn(),
  rename: vi.fn(),
  remove: vi.fn(),
  tags: [
    { id: "qa-1", name: "Statements" },
    { id: "qa-2", name: "Receipts" },
  ],
  categoryFile: "synthetic-file",
  assignedFile: "synthetic-file",
  readonlyCategory: false,
}));
vi.mock("@timestate/module-category/client", async (getOriginal) => {
  const original = await getOriginal<typeof import("@timestate/module-category/client")>();
  return {
    ...original,
    useCategoryGet: () => ({
      isSuccess: true,
      data: { fileId: m.categoryFile, category: null },
      isFetching: false,
    }),
    useCategorySet: () => ({ mutate: m.category, isPending: false }),
  };
});
vi.mock("@timestate/module-tag/client", () => ({
  useFileTagsGet: () => ({
    isSuccess: true,
    data: { fileId: m.assignedFile, tags: [m.tags[0]] },
    isFetching: false,
  }),
  useTagList: () => ({ isSuccess: true, data: { items: m.tags }, isFetching: false }),
  useFileTagsSet: () => ({ mutate: m.assign, isPending: false }),
  useTagCreate: () => ({ mutate: m.create, isPending: false }),
  useTagUpdate: () => ({ mutate: m.rename, isPending: false }),
  useTagDelete: () => ({ mutate: m.remove, isPending: false }),
}));
const scope = {} as QueryScope;
function fixture(node: ReactNode) {
  const props = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale: "en-IN" }));
  return render(
    <IntlProvider
      locale={props.locale}
      messages={props.messages}
      timeZone={props.timeZone}
      formats={props.formats}
    >
      {node}
    </IntlProvider>,
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  m.categoryFile = m.assignedFile = "synthetic-file";
});
afterEach(cleanup);
describe("Library taxonomy controls", () => {
  it("rejects duplicate Unicode-normalized tag names but keeps its existing name during editing", () => {
    expect(canSaveTagName(" Ｓtatements ", m.tags)).toBe(false);
    expect(canSaveTagName("statements", m.tags, "qa-1")).toBe(true);
    expect(canSaveTagName(" ", m.tags)).toBe(false);
    expect(canSaveTagName("a".repeat(81), m.tags)).toBe(false);
  });
  it("only changes category after explicit Save, without folder or name changes", async () => {
    fixture(<LibraryFileTaxonomy scope={scope} fileId="synthetic-file" canWrite />);
    const key = categories[0];
    fireEvent.click(screen.getByRole("button", { name: /Category Uncategorized/i }));
    const radio = (await screen.findAllByRole("menuitemradio"))[1];
    if (!radio) throw new Error("Missing category option");
    fireEvent.click(radio);
    expect(m.category).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save category" }));
    expect(m.category).toHaveBeenCalledExactlyOnceWith({
      query: {},
      params: { id: "synthetic-file" },
      body: { category: key },
    });
  });
  it("replaces assignments explicitly with selected owned tag IDs", () => {
    fixture(<LibraryFileTaxonomy scope={scope} fileId="synthetic-file" canWrite />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Receipts" }));
    expect(m.assign).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save tags" }));
    expect(m.assign).toHaveBeenCalledExactlyOnceWith({
      query: {},
      params: { id: "synthetic-file" },
      body: { tagIds: ["qa-1", "qa-2"] },
    });
  });
  it("makes read-only role controls inert and rejects mismatched file responses", () => {
    fixture(<LibraryFileTaxonomy scope={scope} fileId="synthetic-file" canWrite={false} />);
    expect(screen.getByRole("button", { name: /Category Uncategorized/i })).toHaveProperty(
      "disabled",
      true,
    );
    expect(screen.getByRole("checkbox", { name: "Receipts" })).toHaveProperty("disabled", true);
    expect(screen.queryByRole("button", { name: "Save tags" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Manage tags" })).toBeNull();
    cleanup();
    m.categoryFile = m.assignedFile = "different-file";
    fixture(<LibraryFileTaxonomy scope={scope} fileId="synthetic-file" canWrite />);
    expect(screen.queryByRole("button", { name: /Category Uncategorized/i })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(m.assign).not.toHaveBeenCalled();
  });
  it("enforces assignment cap and blocks stale assignments", () => {
    const tags = Array.from({ length: tagAssignmentLimit + 1 }, (_, i) => ({
      id: String(i),
      name: "Tag " + i,
    }));
    fixture(
      <TagAssignmentEditor
        scope={scope}
        fileId="synthetic-file"
        assigned={tags.slice(0, tagAssignmentLimit)}
        tags={tags}
        canWrite
        busy={false}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "Tag 50" })).toHaveProperty("disabled", true);
    cleanup();
    fixture(
      <TagAssignmentEditor
        scope={scope}
        fileId="synthetic-file"
        assigned={[{ id: "missing", name: "Missing" }]}
        tags={tags}
        canWrite
        busy={false}
      />,
    );
    expect(screen.getByRole("button", { name: "Save tags" })).toHaveProperty("disabled", true);
  });
  it("requires a separate confirmation with explicit global scope before removing any tag", () => {
    fixture(<LibraryTagManager scope={scope} open onOpenChange={vi.fn()} />);
    const dialog = screen.getByRole("dialog");
    const remove = within(dialog).getAllByRole("button", { name: "Delete tag" })[0];
    if (!remove) throw new Error("Missing synthetic tag remove button");
    fireEvent.click(remove);
    expect(m.remove).not.toHaveBeenCalled();
    const confirmation = within(dialog).getByRole("alert");
    expect(confirmation.textContent).toContain("every file using it");
    expect(confirmation.textContent).toContain("will not be deleted");
    fireEvent.click(within(confirmation).getByRole("button", { name: "Delete tag" }));
    expect(m.remove).toHaveBeenCalledTimes(1);
    expect(m.remove.mock.calls[0]?.[0]).toEqual({ query: {}, params: { id: "qa-1" }, body: {} });
  });
});
