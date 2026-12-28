import { z } from "zod";

import { params } from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

const tagName = z.string().trim().min(1).max(80);
export const tagRecord = z.object({
  id: z.uuid(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const fileTagsRecord = z.object({ fileId: z.uuid(), tags: z.array(tagRecord) });
export const listTagsRecord = z.object({ items: z.array(tagRecord) });
const empty = z.strictObject({});
const tagBody = z.strictObject({ name: tagName });
export const taxonomyInputs = {
  tagsList: rpcProcedureInput({ body: empty }),
  tagsCreate: rpcProcedureInput({ body: tagBody }),
  tagsUpdate: rpcProcedureInput({ body: tagBody, params }),
  tagsDelete: rpcProcedureInput({ body: empty, params }),
  fileTagsGet: rpcProcedureInput({ body: empty, params }),
  fileTagsSet: rpcProcedureInput({
    body: z.strictObject({
      tagIds: z
        .array(z.uuid())
        .max(50)
        .refine((ids) => new Set(ids).size === ids.length, "Tag ids must be unique"),
    }),
    params,
  }),
};
