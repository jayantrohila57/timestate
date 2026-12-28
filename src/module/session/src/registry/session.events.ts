import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

const payload = z.object({ userId: z.string() });
export const sessionEvents = defineModuleEvents("session", [
  {
    id: "user.sessionsrevoked",
    name: "User sessions revoked",
    description: "One or more user sessions revoked",
    resource: "user",
    verb: "sessionsrevoked",
    payload,
  },
]);
