import { z } from "zod";

import { defineModuleEvents } from "@timestate/feature-events";

export const tagEvents = defineModuleEvents("tag", [
  {
    id: "tag.created",
    name: "tag.created",
    description: "Successful owner-scoped create.tag operation",
    resource: "tag",
    verb: "created",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "tag.updated",
    name: "tag.updated",
    description: "Successful owner-scoped update.tag operation",
    resource: "tag",
    verb: "updated",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "tag.deleted",
    name: "tag.deleted",
    description: "Successful owner-scoped delete.tag operation",
    resource: "tag",
    verb: "deleted",
    payload: z.object({ targetId: z.string() }),
  },
  {
    id: "filetags.assigned",
    name: "filetags.assigned",
    description: "Successful owner-scoped set.filetags operation",
    resource: "filetags",
    verb: "assigned",
    payload: z.object({ targetId: z.string() }),
  },
]);
