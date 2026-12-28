import { z } from "zod";

import {
  knownInspectionStatuses,
  knownKinds,
  params,
} from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export const metadataStatus = z.enum(knownInspectionStatuses);
export const metadataKind = z.enum(knownKinds);
export const metadataDetails = z.object({
  formatConfirmed: z.boolean(),
  encrypted: z.boolean().nullable().optional(),
  pageCount: z.number().int().nonnegative().optional(),
  textLayer: z.enum(["digital", "scanned", "mixed", "unknown"]).optional(),
  inspectedPages: z.number().int().nonnegative().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  lineCount: z.number().int().nonnegative().optional(),
  characterCount: z.number().int().nonnegative().optional(),
  note: z.string().max(300).optional(),
});
export const metadataResult = z.object({
  status: metadataStatus.exclude(["not_inspected", "inspecting"]),
  details: metadataDetails,
});
export const metadataRecord = z.object({
  fileId: z.uuid(),
  sha256Hex: z.string(),
  kind: metadataKind.nullable(),
  status: metadataStatus,
  details: metadataDetails.nullable(),
  updatedAt: z.iso.datetime().nullable(),
});
export type MetadataResult = z.infer<typeof metadataResult>;
export const metadataInput = rpcProcedureInput({ body: z.strictObject({}), params });
