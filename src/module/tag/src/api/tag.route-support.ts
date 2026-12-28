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

const exampleTag = { id: exampleId, name: "Tax", createdAt: exampleDate, updatedAt: exampleDate };

export const examples = {
  tagRecord: exampleTag,
  listTagsRecord: { items: [exampleTag] },
  fileTagsRecord: { fileId: exampleId, tags: [exampleTag] },
  deletedSchema: { id: exampleId, deleted: true },
};
