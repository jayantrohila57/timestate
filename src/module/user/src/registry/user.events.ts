import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

const payload = z.object({ userId: z.string() });
export const userEvents = defineModuleEvents("user", [
  {
    id: "user.suspended",
    name: "User suspended",
    description: "User suspended and sessions revoked",
    resource: "user",
    verb: "suspended",
    payload,
  },

  {
    id: "user.unsuspended",
    name: "User unsuspended",
    description: "User access restored",
    resource: "user",
    verb: "unsuspended",
    payload,
  },
]);
