import { privateFilesAction, routeDocs } from "@timestate/module-private-files";
import { resolveUserEntitlements } from "@timestate/packages-db";
import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  downloadSchema,
  fileFilter,
  fileListSchema,
  fileRecordSchema,
  inputs,
  params,
  storageQuotaSchema,
} from "../schema/file.schema.js";
import { privateFilesService } from "../services/file.service.js";
import { examples } from "./file.route-support.js";

export function fileQueryProcedures() {
  return {
    fileStorageQuota: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/storage-quota",
          "Library · Files",
          routeDocs(
            "Get owner storage quota",
            {
              limitBytes: resolveUserEntitlements("example").storageBytes,
              usedBytes: 0,
              reservedBytes: 0,
              remainingBytes: resolveUserEntitlements("example").storageBytes,
              segments: [],
              typeSegments: [],
            },
            false,
          ),
        ),
      )
      .input(inputs.fileStorageQuota.clientSchema)
      .output(timestateResponseSchema(storageQuotaSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.fileStorageQuota" },
          inputs.fileStorageQuota,
          input,
          () =>
            privateFilesAction(context, "quota.file", undefined, () =>
              privateFilesService.storageQuota(context),
            ),
        ),
      ),

    fileList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/files",
          "Library · Files",
          routeDocs("List files", examples.fileListSchema, false),
        ),
      )
      .input(inputs.fileList.clientSchema)
      .output(timestateResponseSchema(fileListSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "library.fileList" }, inputs.fileList, input, (req) =>
          privateFilesAction(context, "list.file", undefined, () =>
            privateFilesService.listFiles(context, fileFilter.parse(req.query)),
          ),
        ),
      ),
    fileGet: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/files/{id}",
          "Library · Files",
          routeDocs("Get file", examples.fileRecordSchema, false),
        ),
      )
      .input(inputs.fileGet.clientSchema)
      .output(timestateResponseSchema(fileRecordSchema))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "library.fileGet" }, inputs.fileGet, input, (req) =>
          privateFilesAction(context, "get.file", params.parse(req.params).id, () =>
            privateFilesService.getFile(context, params.parse(req.params).id),
          ),
        ),
      ),
    fileDownload: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/library/files/{id}/download",
          "Library · Files",
          routeDocs("Download file", examples.downloadSchema, false),
        ),
      )
      .input(inputs.fileDownload.clientSchema)
      .output(timestateResponseSchema(downloadSchema))
      .handler(({ context, input }) =>
        runEnvelope(
          context,
          { procedure: "library.fileDownload" },
          inputs.fileDownload,
          input,
          (req) =>
            privateFilesAction(context, "download.file", params.parse(req.params).id, () =>
              privateFilesService.downloadFile(context, params.parse(req.params).id),
            ),
        ),
      ),
  };
}
