import type { z } from "zod";
import type { metadataStatus } from "../schema/metadata.schema.js";

export function MetadataLabel({ status }: { status: z.infer<typeof metadataStatus> }) {
  return status.replaceAll("_", " ");
}
