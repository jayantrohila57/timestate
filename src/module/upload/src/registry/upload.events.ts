import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

export const uploadEvents = defineModuleEvents("upload", [
  {
    id: "upload.initiated",
    name: "upload.initiated",
    description: "Successful owner-scoped initiate.upload operation",
    resource: "upload",
    verb: "initiated",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "upload.staged",
    name: "upload.staged",
    description: "Successful owner-scoped stage.upload operation",
    resource: "upload",
    verb: "staged",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "upload.completed",
    name: "upload.completed",
    description: "Successful owner-scoped complete.upload operation",
    resource: "upload",
    verb: "completed",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "upload.canceled",
    name: "upload.canceled",
    description: "Successful owner-scoped cancel.upload operation",
    resource: "upload",
    verb: "canceled",
    payload: z.object({ targetId: z.string() }),
  },
]);
