import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

export const fileEvents = defineModuleEvents("file", [
  {
    id: "file.uploaded",
    name: "file.uploaded",
    description: "Successful owner-scoped upload.file operation",
    resource: "file",
    verb: "uploaded",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "file.updated",
    name: "file.updated",
    description: "Successful owner-scoped update.file operation",
    resource: "file",
    verb: "updated",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "file.deleted",
    name: "file.deleted",
    description: "Successful owner-scoped delete.file operation",
    resource: "file",
    verb: "deleted",
    payload: z.object({ targetId: z.string() }),
  },
]);
