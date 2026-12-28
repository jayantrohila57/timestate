import { defineModuleEvents } from "@timestate/feature-events";
import { z } from "zod";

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
