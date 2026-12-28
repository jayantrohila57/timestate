import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { params } from "@timestate/module-private-files/schemas";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import { metadataInput, metadataRecord } from "../schema/metadata.schema.js";
import { privateFilesMetadataService } from "../services/metadata.service.js";

const withEvent =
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
export function metadataRoutes() {
  return {
    metadataGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/files/{id}/metadata",
          "Metadata",
          routeDocs(
            "Get file metadata",
            {
              fileId: exampleId,
              sha256Hex: exampleFile.sha256Hex,
              kind: "pdf",
              status: "not_inspected",
              details: null,
              updatedAt: null,
            },
            false,
          ),
        ),
      )
      .input(metadataInput.clientSchema)
      .output(timestateResponseSchema(metadataRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.metadataGet" },
          metadataInput,
          input,
          (req) =>
            privateFilesAction(context, "get.metadata", params.parse(req.params).id, () =>
              privateFilesMetadataService.get(context, params.parse(req.params).id),
            ),
        ),
      ),
    metadataInspect: authenticatedProcedure
      .meta(
        restRoute(
          "POST",
          "/files/{id}/metadata/inspect",
          "Metadata",
          routeDocs(
            "Inspect or retry file metadata",
            {
              fileId: exampleId,
              sha256Hex: exampleFile.sha256Hex,
              kind: "pdf",
              status: "inspecting",
              details: null,
              updatedAt: exampleDate,
            },
            false,
          ),
        ),
      )
      .input(metadataInput.clientSchema)
      .output(timestateResponseSchema(metadataRecord))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "privateFiles.metadataInspect" },
          metadataInput,
          input,
          (req) =>
            withEvent("metadata.requested")(
              context,
              "inspect.metadata",
              params.parse(req.params).id,
              () => privateFilesMetadataService.inspect(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
