import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

export const categoryEvents = defineModuleEvents("category", [
  {
    id: "category.assigned",
    name: "category.assigned",
    description: "Successful owner-scoped set.category operation",
    resource: "category",
    verb: "assigned",
    payload: z.object({ targetId: z.string() }),
  },
]);
