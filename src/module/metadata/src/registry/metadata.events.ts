import { defineModuleEvents } from "@timestate/feature-events";
import { z } from "zod";
export const metadataEvents = defineModuleEvents("metadata", [
  {
    id: "metadata.requested",
    name: "metadata.requested",
    description: "Successful owner-scoped inspect.metadata operation",
    resource: "metadata",
    verb: "requested",
    payload: z.object({ targetId: z.string() }),
  },
]);
