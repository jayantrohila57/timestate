import type { FileRow, PrivateFilesExecutor } from "@timestate/module-private-files";

import { afterEach, describe, expect, it, vi } from "vitest";

import { privateFilesRepository } from "@timestate/module-private-files";

import { applyAutomaticDocumentName } from "./document-classification.service.js";

const file: FileRow = {
  id: "fixture-file",
  ownerId: "fixture-owner",
  folderId: null,
  objectKey: "private/synthetic",
  fileName: "original.PDF",
  originalFileName: "original.PDF",
  renameState: "pending",
  mimeType: "application/pdf",
  sizeBytes: 1,
  sha256Hex: "a".repeat(64),
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};
function fixture(row?: FileRow, collisions: unknown[][] = []) {
  vi.spyOn(privateFilesRepository, "findFile").mockResolvedValue(row);
  const set = vi.fn(() => ({ where: async () => [] }));
  const select = vi.fn(() => ({
    from: () => ({ where: () => ({ limit: async () => collisions.shift() ?? [] }) }),
  }));
  return {
    tx: { update: () => ({ set }), select } as unknown as PrivateFilesExecutor,
    set,
    select,
  };
}
afterEach(() => vi.restoreAllMocks());
const decision = {
  route: "bank_accounts",
  reasonCode: "CLASSIFIED",
  documentDate: "2026-01-15",
} as const;
describe("automatic name finalization", () => {
  it("changes only display name metadata and locks the automatic name", async () => {
    const f = fixture(file);
    await applyAutomaticDocumentName(f.tx, file.ownerId, file.id, decision);
    expect(f.set).toHaveBeenCalledWith({
      fileName: "Bank Statement - 2026-01-15.PDF",
      renameState: "auto",
      updatedAt: expect.any(Date),
    });
  });
  it("adds a collision suffix without exposing the original name or object key", async () => {
    const f = fixture(file, [[{ id: "occupied" }], []]);
    await applyAutomaticDocumentName(f.tx, file.ownerId, file.id, decision);
    expect(f.set).toHaveBeenCalledWith({
      fileName: "Bank Statement - 2026-01-15 (2).PDF",
      renameState: "auto",
      updatedAt: expect.any(Date),
    });
  });
  it.each(["auto", "manual", "restored", "skipped", null] as const)(
    "does not rename again with state %s",
    async (renameState) => {
      const f = fixture({ ...file, renameState });
      await applyAutomaticDocumentName(f.tx, file.ownerId, file.id, decision);
      expect(f.set).not.toHaveBeenCalled();
      expect(f.select).not.toHaveBeenCalled();
    },
  );
  it("does not rename historical files or other owners' absent files", async () => {
    for (const row of [{ ...file, originalFileName: null }, undefined]) {
      vi.restoreAllMocks();
      const f = fixture(row);
      await applyAutomaticDocumentName(f.tx, file.ownerId, file.id, decision);
      expect(f.set).not.toHaveBeenCalled();
    }
  });
  it("preserves the name on uncertain classification", async () => {
    const f = fixture(file);
    await applyAutomaticDocumentName(f.tx, file.ownerId, file.id, {
      route: null,
      reasonCode: "CLASSIFICATION_REVIEW",
    });
    expect(f.set).toHaveBeenCalledWith({ renameState: "skipped" });
  });
});
