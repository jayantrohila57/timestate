import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const searchSchema = z
  .object({
    folderId: z.uuid().optional(),
    fileId: z.uuid().optional(),
    fileAction: z.enum(["edit", "metadata", "category", "tags"]).optional(),
    fileOffset: z.coerce.number().int().min(0).max(1000000).optional(),
    folderOffset: z.coerce.number().int().min(0).max(1000000).optional(),
    upload: z.union([z.literal(1), z.literal("1")]).optional(),
  })
  .passthrough();

export const Route = createFileRoute("/$locale/_authenticated/library/")({
  validateSearch: searchSchema,
  component: () => null,
});
