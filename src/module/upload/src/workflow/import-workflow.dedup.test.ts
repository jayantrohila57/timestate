import type { PrivateFilesExecutor } from "@timestate/module-private-files";
import type { WorkflowItemRow } from "./import-workflow.repository.js";

import { afterEach, describe, expect, it, vi } from "vitest";

import { reusableImportIndex } from "@timestate/module-metadata";
import { privateFilesRepository } from "@timestate/module-private-files";

import { resolveDuplicateWorkflowClaim } from "./import-workflow.dedup.js";

vi.mock("@timestate/module-metadata", () => ({ reusableImportIndex: vi.fn() }));
const file = {
  id: "same-file",
  ownerId: "owner",
  folderId: "categorized",
  fileName: "original.txt",
  originalFileName: "original.txt",
  renameState: "pending" as const,
  mimeType: "text/plain",
  sizeBytes: 12,
  objectKey: "owned-object",
  sha256Hex: "f".repeat(64),
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const item = {
  id: "new-workflow",
  batchId: "new-batch",
  ownerId: "owner",
  uploadId: "new-upload",
  clientFileId: null,
  fileId: file.id,
  attempts: 0,
  consecutiveAttempts: 0,
  status: "queued",
  stage: "verifying",
  reasonCode: null,
  runToken: null,
  leaseUntil: null,
  chunkCount: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} satisfies WorkflowItemRow;
const previous = { ...item, id: "previous", status: "completed", chunkCount: 2 };
const history = [
  { substep: "classify_document", status: "completed", reasonCode: "CLASSIFIED" },
  { substep: "organize_file", status: "completed", reasonCode: "FOLDER_ASSIGNED" },
];
function executor(responses: unknown[][]) {
  const rows = [...responses];
  const select = vi.fn(() => {
    const result = Promise.resolve(rows.shift() ?? []);
    const query = {
      from: () => query,
      where: () => query,
      orderBy: () => query,
      limit: () => result,
      // biome-ignore lint/suspicious/noThenProperty: Drizzle query builders are thenable.
      then: result.then.bind(result),
    };
    return query;
  });
  const set = vi.fn((fields: object) => ({
    where: () => ({ returning: async () => [{ ...item, ...fields }] }),
  }));
  const values = vi.fn().mockResolvedValue(undefined);
  const db = { select, update: () => ({ set }), insert: () => ({ values }) };
  return { db: db as unknown as PrivateFilesExecutor, set, values, select };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(reusableImportIndex).mockReset();
});
function activeOrganizedFile() {
  vi.spyOn(privateFilesRepository, "findFile").mockResolvedValue(file);
  vi.spyOn(privateFilesRepository, "findFolder").mockResolvedValue({
    id: "categorized",
    ownerId: "owner",
    parentId: null,
    systemKey: "banking",
    name: "Bank Accounts",
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}
describe("duplicate same-file workflow claim under owner lock", () => {
  it("defers while a sibling owns the active lease", async () => {
    const { db, set, select } = executor([[{ id: "running" }]]);
    expect(await resolveDuplicateWorkflowClaim(db, item, {})).toEqual({ kind: "defer" });
    expect(select).toHaveBeenCalledTimes(1);
    expect(set).not.toHaveBeenCalled();
    expect(reusableImportIndex).not.toHaveBeenCalled();
  });
  it("marks completed using verified prior index/category, with no AI execution", async () => {
    activeOrganizedFile();
    vi.mocked(reusableImportIndex).mockResolvedValue(2);
    const { db, set, values } = executor([[], [{ value: "bank-statement" }], [previous], history]);
    expect(await resolveDuplicateWorkflowClaim(db, item, {})).toMatchObject({
      kind: "reuse",
      row: { status: "completed", chunkCount: 2, reasonCode: "DUPLICATE_REUSED" },
    });
    expect(set).toHaveBeenCalledTimes(1);
    expect(values).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ substep: "save_index", reasonCode: "DUPLICATE_REUSED" }),
      ]),
    );
  });
  it("resumes incomplete or invalid index instead of pretending success", async () => {
    activeOrganizedFile();
    vi.mocked(reusableImportIndex).mockResolvedValue(undefined);
    const { db, set } = executor([[], [{ value: "bank-statement" }], [previous], history]);
    expect(await resolveDuplicateWorkflowClaim(db, item, {})).toEqual({ kind: "process" });
    expect(set).not.toHaveBeenCalled();
  });
  it("does not reuse a deleted or missing source", async () => {
    vi.spyOn(privateFilesRepository, "findFile").mockResolvedValue(undefined);
    const { db, set } = executor([[]]);
    expect(await resolveDuplicateWorkflowClaim(db, item, {})).toEqual({ kind: "process" });
    expect(set).not.toHaveBeenCalled();
    expect(reusableImportIndex).not.toHaveBeenCalled();
  });
});
