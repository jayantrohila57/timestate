import type { QueryScope } from "@timestate/feature-query-kit";
import type { SessionUser } from "@/lib/auth-api";
import type { RouterContext } from "@/router-context";

import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { defaultDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";
import { useAuthSignOut } from "@timestate/module-auth/client";
import { useFileDownloadMutation, useFileList } from "@timestate/module-file/client";
import { FileWorkspace } from "@timestate/module-file/components";
import { useFolderCreate, useFolderGet, useFolderList } from "@timestate/module-folder/client";
import { type Upload, useUploadCancel, useUploadFile } from "@timestate/module-upload/client";

import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { env } from "@/env";
import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";

const searchSchema = z.object({
  folderId: z.uuid().optional(),
  fileOffset: z.coerce.number().int().min(0).max(1000000).optional(),
  folderOffset: z.coerce.number().int().min(0).max(1000000).optional(),
});
export const Route = createFileRoute("/$locale/workspace")({
  validateSearch: searchSchema,
  beforeLoad: async ({ context, params, location }) => {
    const queryClient = (context as RouterContext).queryClient;
    const session = await queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (!session)
      throw redirect({
        to: "/$locale/sign-in",
        params: { locale: params.locale },
        search: { redirect: location.href },
      });
    return { session };
  },
  component: WorkspacePage,
});
function WorkspacePage() {
  const { locale } = Route.useParams();
  const { folderId, fileOffset = 0, folderOffset = 0 } = Route.useSearch();
  const { session } = Route.useRouteContext() as { session: SessionUser };
  const supportedLocale = locale as SupportedLocale;
  const scope: QueryScope = {
    actorId: session.id,
    preferences: defaultDisplayPreferences(supportedLocale),
    config: { apiOrigin: env.VITE_API_ORIGIN },
  };
  const queryClient = useQueryClient(),
    navigate = useNavigate();
  const [feedback, setFeedback] = useState<string | undefined>();
  const [upload, setUpload] = useState<Upload | undefined>();
  const filter = folderId ? { folderId } : { root: "true" as const };
  const files = useFileList(scope, {
    params: {},
    body: {},
    query: { ...filter, offset: fileOffset, limit: 25, tagMode: "all" },
  });
  const folders = useFolderList(scope, {
    params: {},
    body: {},
    query: { ...filter, offset: folderOffset, limit: 25 },
  });
  const currentFolder = useFolderGet(
    scope,
    { params: { id: folderId ?? "" }, body: {}, query: {} },
    { enabled: folderId !== undefined },
  );
  const creating = useFolderCreate(scope),
    uploading = useUploadFile(scope),
    cancelling = useUploadCancel(scope),
    downloading = useFileDownloadMutation(scope),
    signingOut = useAuthSignOut(scope);
  const showError = (error: Error) => setFeedback(error.message);
  const openFolder = (id?: string) =>
    void navigate({
      to: "/$locale/workspace",
      params: { locale },
      search: id ? { folderId: id } : {},
    });
  const saveDownload = ({
    file,
    contentBase64,
  }: Awaited<ReturnType<typeof import("@timestate/module-file/client").fileDownload.call>>) => {
    const bytes = Uint8Array.from(atob(contentBase64), (char) => char.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.fileName;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const error = files.error ?? folders.error ?? currentFolder.error;
  return (
    <WorkspaceShell
      locale={locale}
      session={session}
      signingOut={signingOut.isPending}
      onSignOut={() =>
        signingOut.mutate(
          { query: {}, params: {}, body: {} },
          {
            onSuccess: async () => {
              await clearAuthCache(queryClient, authScope(supportedLocale));
              queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
              await navigate({
                to: "/$locale/sign-in",
                params: { locale },
                search: { redirect: undefined },
              });
            },
            onError: showError,
          },
        )
      }
    >
      <FileWorkspace
        folderId={folderId}
        onOpenFolder={openFolder}
        onBack={() => openFolder(currentFolder.data?.parentId ?? undefined)}
        currentFolder={currentFolder.data}
        fileList={files.data}
        folderList={folders.data}
        loading={files.isPending || folders.isPending || (!!folderId && currentFolder.isPending)}
        error={error?.message}
        feedback={feedback}
        upload={upload}
        uploading={uploading.isPending || cancelling.isPending}
        creating={creating.isPending}
        downloading={downloading.isPending}
        canWrite={session.roles.includes("user") || session.roles.includes("admin")}
        fileOffset={fileOffset}
        folderOffset={folderOffset}
        onRetry={() => {
          void files.refetch();
          void folders.refetch();
          if (folderId) void currentFolder.refetch();
        }}
        onFolder={(name) => {
          setFeedback(undefined);
          creating.mutate(
            { query: {}, params: {}, body: { name, parentId: folderId ?? null } },
            { onSuccess: (response) => setFeedback(response.message), onError: showError },
          );
        }}
        onUpload={(file) => {
          setFeedback(undefined);
          setUpload(undefined);
          uploading.mutate(
            { file, folderId, onProgress: setUpload },
            { onSuccess: (response) => setFeedback(response.message), onError: showError },
          );
        }}
        onDownload={(file) =>
          downloading.mutate(
            { params: { id: file.id }, query: {}, body: {} },
            { onSuccess: (response) => saveDownload(response.data), onError: showError },
          )
        }
        onCancelUpload={() => {
          if (upload)
            cancelling.mutate(
              { params: { id: upload.id }, query: {}, body: {} },
              {
                onSuccess: (response) => {
                  setUpload(response.data);
                  setFeedback(response.message);
                },
                onError: showError,
              },
            );
        }}
        onFilePage={(offset) =>
          void navigate({
            to: "/$locale/workspace",
            params: { locale },
            search: { folderId, fileOffset: offset, folderOffset },
          })
        }
        onFolderPage={(offset) =>
          void navigate({
            to: "/$locale/workspace",
            params: { locale },
            search: { folderId, fileOffset, folderOffset: offset },
          })
        }
      />
    </WorkspaceShell>
  );
}
