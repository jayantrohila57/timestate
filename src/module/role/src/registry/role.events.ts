import { defineModuleEvents } from "@timestate/feature-events";
import { z } from "zod";

const payload = z.object({ userId: z.string() });
export const roleEvents = defineModuleEvents("role", [
  {
    id: "user.roleschanged",
    name: "User roles changed",
    description: "User privileges changed",
    resource: "user",
    verb: "roleschanged",
    payload,
  },
]);
