import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { FileList, Folder, FolderList, ListedFile, Upload } from "@/lib/private-files-api";

type Props = {
  locale: string;
  folderId?: string | undefined;
  currentFolder?: Folder | undefined;
  fileList?: FileList | undefined;
  folderList?: FolderList | undefined;
  loading: boolean;
  error?: string | undefined;
  feedback?: string | undefined;
  upload?: Upload | undefined;
  uploading: boolean;
  creating: boolean;
  downloading: boolean;
  canWrite: boolean;
  fileOffset: number;
  folderOffset: number;
  onRetry: () => void;
  onFolder: (name: string) => void;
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
export function FileWorkspace(p: Props) {
  const [name, setName] = useState("");
  return (
    <section className="workspace-files" aria-label="File workspace">
      <div className="workspace-page-heading">
        <div>
          <p className="workspace-eyebrow">Private documents</p>
          <h1>{p.currentFolder?.name ?? "Files"}</h1>
          <p className="workspace-muted">Upload and organize your financial documents securely.</p>
        </div>
        {p.canWrite && (
          <label className="workspace-primary workspace-upload-button">
            {p.uploading ? "Uploading…" : "Upload file"}
            <input
              type="file"
              accept=".pdf,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.webp,.tif,.tiff,.bmp,.gif"
              disabled={p.uploading}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) p.onUpload(file);
                event.currentTarget.value = "";
              }}
            />
          </label>
        )}
      </div>
      {p.folderId && (
        <p>
          <Link
            className="workspace-text-link"
            to="/$locale/workspace"
            params={{ locale: p.locale }}
            search={p.currentFolder?.parentId ? { folderId: p.currentFolder.parentId } : {}}
          >
            ← Back to parent
          </Link>
        </p>
      )}
      {p.feedback && (
        <p className="workspace-feedback" role="status">
          {p.feedback}
        </p>
      )}
      {p.upload && (
        <div className="workspace-upload-progress" role="status">
          <div>
            <strong>{p.upload.fileName}</strong>
            <span>
              {p.upload.percentage}% · {p.upload.status}
            </span>
          </div>
          <progress max={100} value={p.upload.percentage} />
          {!p.uploading && ["initiated", "uploading"].includes(p.upload.status) && (
            <button className="workspace-button" type="button" onClick={p.onCancelUpload}>
              Cancel incomplete upload
            </button>
          )}
        </div>
      )}
      {p.canWrite && (
        <form
          className="workspace-folder-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) {
              p.onFolder(name.trim());
              setName("");
            }
          }}
        >
          <label htmlFor="workspace-folder-name">New folder</label>
          <input
            id="workspace-folder-name"
            placeholder="Folder name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={200}
          />
          <button className="workspace-button" disabled={p.creating || !name.trim()} type="submit">
            {p.creating ? "Creating…" : "Create"}
          </button>
        </form>
      )}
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
          <div className="workspace-section-heading">
            <h2>Folders</h2>
            <span className="workspace-muted">{p.folderList?.total ?? 0}</span>
          </div>
          {p.folderList?.items.length ? (
            <ul className="workspace-folder-list">
              {p.folderList.items.map((folder) => (
                <li key={folder.id}>
                  <Link
                    to="/$locale/workspace"
                    params={{ locale: p.locale }}
                    search={{ folderId: folder.id }}
                  >
                    <span aria-hidden="true">▰</span>
                    {folder.name}
                    <span aria-hidden="true">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="workspace-empty">No folders in this location.</p>
          )}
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
                        <small>{file.category?.replaceAll("_", " ") ?? "Uncategorized"}</small>
                      </td>
                      <td>{file.kind?.toUpperCase() ?? "—"}</td>
                      <td>{sizeLabel(file.sizeBytes)}</td>
                      <td>{file.inspectionStatus.replaceAll("_", " ")}</td>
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
              <p>Upload a statement or document to get started.</p>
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
