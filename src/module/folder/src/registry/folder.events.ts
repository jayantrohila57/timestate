import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

export const folderEvents = defineModuleEvents("folder", [
  {
    id: "folder.created",
    name: "folder.created",
    description: "Successful owner-scoped create.folder operation",
    resource: "folder",
    verb: "created",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "folder.updated",
    name: "folder.updated",
    description: "Successful owner-scoped update.folder operation",
    resource: "folder",
    verb: "updated",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "folder.deleted",
    name: "folder.deleted",
    description: "Successful owner-scoped delete.folder operation",
    resource: "folder",
    verb: "deleted",
    payload: z.object({ targetId: z.string() }),
  },
]);
