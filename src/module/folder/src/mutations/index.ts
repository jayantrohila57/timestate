import type { z } from "zod";
import type { folderRecordSchema } from "../schema/folder.schema.js";

import { type QueryScope, useKitMutation } from "@timestate/feature-query-kit";
import { updateFolder } from "@timestate/module-private-files/schemas";

import { folderGet } from "../queries/contracts.js";
import { folderCreate, folderDelete, folderUpdate } from "./contracts.js";

export const useFolderCreateMutation = (scope: QueryScope) =>
  useKitMutation(scope, folderCreate, ["folder", "activity", "stats"]);
export const useFolderUpdateMutation = (scope: QueryScope) =>
  useKitMutation(scope, folderUpdate, ["folder", "file", "activity", "stats"], {
    key: (input) => folderGet.key(scope, { query: {}, params: input.params, body: {} }),
    update: (previous: z.infer<typeof folderRecordSchema> | undefined, input) =>
      previous && updateFolder.safeParse(input.body).success && input.body.name !== undefined
        ? { ...previous, name: input.body.name }
        : undefined,
  });
export const useFolderDeleteMutation = (scope: QueryScope) =>
  useKitMutation(scope, folderDelete, ["folder", "file", "activity", "stats"]);

export * from "./contracts.js";

export const callFolderCreate = folderCreate.callEnvelope;
export const useFolderCreate = useFolderCreateMutation;

export const callFolderUpdate = folderUpdate.callEnvelope;
export const useFolderUpdate = useFolderUpdateMutation;

export const callFolderDelete = folderDelete.callEnvelope;
export const useFolderDelete = useFolderDeleteMutation;
