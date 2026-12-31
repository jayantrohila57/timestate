// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LibraryFileDetailsDialog } from "@timestate/module-file/file-details-dialog";

const labels = {
  file: "File",
  fileDetails: "Details",
  loading: "Loading",
  error: "Error",
  size: "Size",
  bytes: (count: number) => `${count} bytes`,
  mimeType: "Type",
  updated: "Updated",
  close: "Close",
  originalName: "Original name",
  restoreOriginalName: "Restore original name",
  restoringOriginalName: "Restoring original name",
};
const file = {
  fileName: "Bank Statement.PDF",
  originalFileName: "original.PDF",
  sizeBytes: 15,
  mimeType: "application/pdf",
  updatedAt: "2026-12-30T00:00:00Z",
};
afterEach(cleanup);

describe("Library and History-linked file details restore original name", () => {
  it("shows original name and dispatches accessible restore action", () => {
    const restore = vi.fn();
    render(
      <LibraryFileDetailsDialog
        open
        status="ready"
        file={file}
        locale="en-IN"
        labels={labels}
        onOpenChange={vi.fn()}
        onRestoreOriginalName={restore}
      />,
    );
    expect(screen.getByText("original.PDF")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Restore original name" }));
    expect(restore).toHaveBeenCalledTimes(1);
  });
  it("disables while restoring", () => {
    render(
      <LibraryFileDetailsDialog
        open
        status="ready"
        file={file}
        locale="en-IN"
        labels={labels}
        onOpenChange={vi.fn()}
        onRestoreOriginalName={vi.fn()}
        restoringOriginalName
      />,
    );
    expect(screen.getByRole("button", { name: "Restoring original name" })).toHaveProperty(
      "disabled",
      true,
    );
  });
  it("does not show a restore action for historical/restored files or read-only users", () => {
    const { rerender } = render(
      <LibraryFileDetailsDialog
        open
        status="ready"
        file={file}
        locale="en-IN"
        labels={labels}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "Restore original name" })).toBeNull();
    rerender(
      <LibraryFileDetailsDialog
        open
        status="ready"
        file={{ ...file, originalFileName: undefined }}
        locale="en-IN"
        labels={labels}
        onOpenChange={vi.fn()}
        onRestoreOriginalName={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "Restore original name" })).toBeNull();
  });
});
