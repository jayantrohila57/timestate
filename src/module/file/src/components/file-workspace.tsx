import type { z } from "zod";
import type { fileListSchema } from "../schema/file.schema.js";

import { CategoryLabel } from "@timestate/module-category/components";
import {
  type Folder,
  FolderCreateForm,
  FolderList,
  type FolderListData,
} from "@timestate/module-folder/components";
import { MetadataLabel } from "@timestate/module-metadata/components";
import {
  UploadPicker,
  UploadProgress,
  type UploadRecord,
} from "@timestate/module-upload/components";

export type FileList = z.infer<typeof fileListSchema>;
export type ListedFile = FileList["items"][number];

export type FileWorkspaceProps = {
  folderId?: string | undefined;
  currentFolder?: Folder | undefined;
  fileList?: FileList | undefined;
  folderList?: FolderListData | undefined;
  loading: boolean;
  error?: string | undefined;
  feedback?: string | undefined;
  upload?: UploadRecord | undefined;
  uploading: boolean;
  creating: boolean;
  downloading: boolean;
  canWrite: boolean;
  fileOffset: number;
  folderOffset: number;
  onRetry: () => void;
  onFolder: (name: string) => void;
  onOpenFolder: (id: string) => void;
  onBack: () => void;
  onUpload: (file: File) => void;
  onDownload: (file: ListedFile) => void;
  onFilePage: (offset: number) => void;
  onFolderPage: (offset: number) => void;
  onCancelUpload: () => void;
};
function sizeLabel(bytes: number) {
  return bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function Pagination({
  total,
  offset,
  onPage,
  label,
}: {
  total: number;
  offset: number;
  onPage: (offset: number) => void;
  label: string;
}) {
  if (total <= 25) return null;
  return (
    <nav className="workspace-pagination" aria-label={label}>
      <span>
        {offset + 1}–{Math.min(total, offset + 25)} of {total}
      </span>
      <button
        className="workspace-button"
        type="button"
        disabled={offset === 0}
        onClick={() => onPage(Math.max(0, offset - 25))}
      >
        Previous
      </button>
      <button
        className="workspace-button"
        type="button"
        disabled={offset + 25 >= total}
        onClick={() => onPage(offset + 25)}
      >
        Next
      </button>
    </nav>
  );
}
export function FileWorkspace(p: FileWorkspaceProps) {
  return (
    <section className="workspace-files" aria-label="File workspace">
      <div className="workspace-page-heading">
        <div>
          <p className="workspace-eyebrow">Private documents</p>
          <h1>{p.currentFolder?.name ?? "Files"}</h1>
          <p className="workspace-muted">Upload and organize your documents securely.</p>
        </div>
        {p.canWrite && <UploadPicker uploading={p.uploading} onUpload={p.onUpload} />}
      </div>
      {p.folderId && (
        <p>
          <button type="button" className="workspace-text-link" onClick={p.onBack}>
            ← Back to parent
          </button>
        </p>
      )}
      {p.feedback && (
        <p className="workspace-feedback" role="status">
          {p.feedback}
        </p>
      )}
      {p.upload && (
        <UploadProgress upload={p.upload} uploading={p.uploading} onCancel={p.onCancelUpload} />
      )}
      {p.canWrite && <FolderCreateForm creating={p.creating} onCreate={p.onFolder} />}
      {p.loading ? (
        <div className="workspace-state" role="status">
          Loading documents…
        </div>
      ) : p.error ? (
        <div className="workspace-state" role="alert">
          <p>{p.error}</p>
          <button className="workspace-button" type="button" onClick={p.onRetry}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <FolderList data={p.folderList} onOpenFolder={p.onOpenFolder} />
          <Pagination
            label="Folder pages"
            total={p.folderList?.total ?? 0}
            offset={p.folderOffset}
            onPage={p.onFolderPage}
          />
          <div className="workspace-section-heading">
            <h2>Files</h2>
            <span className="workspace-muted">{p.fileList?.total ?? 0}</span>
          </div>
          {p.fileList?.items.length ? (
            <div className="workspace-table-wrap">
              <table className="workspace-file-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Metadata</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {p.fileList.items.map((file) => (
                    <tr key={file.id}>
                      <td>
                        <strong>{file.fileName}</strong>
                        <CategoryLabel category={file.category} />
                      </td>
                      <td>{file.kind?.toUpperCase() ?? "—"}</td>
                      <td>{sizeLabel(file.sizeBytes)}</td>
                      <td>
                        <MetadataLabel status={file.inspectionStatus} />
                      </td>
                      <td>
                        <button
                          className="workspace-button"
                          type="button"
                          disabled={p.downloading}
                          onClick={() => p.onDownload(file)}
                        >
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="workspace-state">
              <h3>No files yet</h3>
              <p>Upload a document to get started.</p>
            </div>
          )}
          <Pagination
            label="File pages"
            total={p.fileList?.total ?? 0}
            offset={p.fileOffset}
            onPage={p.onFilePage}
          />
        </>
      )}
    </section>
  );
}
