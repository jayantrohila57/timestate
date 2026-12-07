import { defineModuleEvents } from "@timestate/feature-events";
import { z } from "zod";

export const bankEvents = defineModuleEvents("bank", [
  {
    id: "bank.created",
    name: "Bank created",
    description: "A bank record was created",
    resource: "bank",
    verb: "created",
    payload: z.object({ bankId: z.string() }),
  },
]);
