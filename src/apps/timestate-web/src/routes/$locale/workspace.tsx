import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { defaultDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";
import { useState } from "react";
import { z } from "zod";
import { FileWorkspace } from "@/components/workspace/file-workspace";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { type SessionUser, signOut } from "@/lib/auth-api";
import { authSessionQueryKey, authSessionQueryOptions } from "@/lib/auth-query";
import { envelopeFeedbackMessage } from "@/lib/envelope-feedback";
import {
  cancelUpload,
  createFolder,
  downloadFile,
  fetchFiles,
  fetchFolder,
  fetchFolders,
  filesQueryKey,
  foldersQueryKey,
  type Upload,
  uploadFile,
} from "@/lib/private-files-api";
import type { RouterContext } from "@/router-context";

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
  const preferences = defaultDisplayPreferences(supportedLocale);
  const queryClient = useQueryClient(),
    navigate = useNavigate();
  const [feedback, setFeedback] = useState<string | undefined>();
  const [upload, setUpload] = useState<Upload | undefined>();

  const files = useQuery({
    queryKey: filesQueryKey(supportedLocale, session.id, folderId, fileOffset),
    queryFn: () => fetchFiles(preferences, folderId, fileOffset),
  });
  const folders = useQuery({
    queryKey: foldersQueryKey(supportedLocale, session.id, folderId, folderOffset),
    queryFn: () => fetchFolders(preferences, folderId, folderOffset),
  });
  const currentFolder = useQuery({
    queryKey: ["privateFiles", locale, session.id, "folder", folderId],
    queryFn: () => fetchFolder(preferences, folderId ?? ""),
    enabled: folderId !== undefined,
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["privateFiles", locale, session.id] });
  const showError = (error: Error) => setFeedback(error.message);
  const creating = useMutation({
    mutationFn: (name: string) => createFolder(preferences, name, folderId),
    onSuccess: async () => {
      setFeedback("Folder created");
      await refresh();
    },
    onError: showError,
  });
  const uploading = useMutation({
    mutationFn: ({ file, targetFolder }: { file: File; targetFolder: string | undefined }) =>
      uploadFile(preferences, file, targetFolder, setUpload),
    onSuccess: async () => {
      setFeedback("File uploaded and verified");
      await refresh();
    },
    onError: showError,
  });
  const cancelling = useMutation({
    mutationFn: (id: string) => cancelUpload(preferences, id),
    onSuccess: (record) => {
      setUpload(record);
      setFeedback("Upload canceled");
    },
    onError: showError,
  });
  const downloading = useMutation({
    mutationFn: (id: string) => downloadFile(preferences, id),
    onSuccess: ({ file, contentBase64 }) => {
      const binary = atob(contentBase64);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.fileName;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: showError,
  });
  const signingOut = useMutation({
    mutationFn: () => signOut(supportedLocale),
    onSuccess: async (envelope) => {
      if (envelope.status !== "success") {
        setFeedback(envelopeFeedbackMessage(preferences, envelope));
        return;
      }
      queryClient.removeQueries({ queryKey: ["privateFiles"] });
      queryClient.removeQueries({ queryKey: ["auth", "session"] });
      queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
      await navigate({
        to: "/$locale/sign-in",
        params: { locale },
        search: { redirect: undefined },
      });
    },
  });
  const error = files.error ?? folders.error ?? currentFolder.error;
  return (
    <WorkspaceShell
      locale={locale}
      session={session}
      signingOut={signingOut.isPending}
      onSignOut={() => signingOut.mutate()}
    >
      <FileWorkspace
        locale={locale}
        folderId={folderId}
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
          creating.mutate(name);
        }}
        onUpload={(file) => {
          setFeedback(undefined);
          setUpload(undefined);
          uploading.mutate({ file, targetFolder: folderId });
        }}
        onDownload={(file) => downloading.mutate(file.id)}
        onCancelUpload={() => {
          if (upload) cancelling.mutate(upload.id);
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
