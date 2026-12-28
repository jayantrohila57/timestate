import { privateFilesAction } from "@timestate/module-private-files";

export const withEvent =
  (eventId: string) =>
  <T>(
    ctx: Parameters<typeof privateFilesAction<T>>[0],
    action: string,
    id: string | undefined,
    execute: () => Promise<import("@timestate/packages-errors").TimestateResponse<T>>,
  ) =>
    privateFilesAction(ctx, action, id, execute, eventId);

const exampleId = "00000000-0000-4000-8000-000000000001";

const exampleDate = "2026-01-01T00:00:00.000Z";

const exampleFile = {
  id: exampleId,
  ownerId: "example-owner",
  fileName: "statement.txt",
  mimeType: "text/plain",
  folderId: null,
  sizeBytes: 3,
  sha256Hex: "a".repeat(64),
  createdAt: exampleDate,
  updatedAt: exampleDate,
};

export const examples = {
  fileRecordSchema: exampleFile,
  fileListSchema: {
    items: [
      { ...exampleFile, kind: "txt", category: null, tags: [], inspectionStatus: "not_inspected" },
    ],
    total: 1,
    limit: 25,
    offset: 0,
  },
  deletedSchema: { id: exampleId, deleted: true },
  downloadSchema: { file: exampleFile, contentBase64: "YWJj" },
};
