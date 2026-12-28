import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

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
