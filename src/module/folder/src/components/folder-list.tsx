import type { z } from "zod";
import type { folderListSchema, folderRecordSchema } from "../schema/folder.schema.js";

export type FolderListData = z.infer<typeof folderListSchema>;
export type Folder = z.infer<typeof folderRecordSchema>;

export function FolderList({
  data,
  onOpenFolder,
}: {
  data?: FolderListData | undefined;
  onOpenFolder: (id: string) => void;
}) {
  return (
    <>
      <div className="workspace-section-heading">
        <h2>Folders</h2>
        <span className="workspace-muted">{data?.total ?? 0}</span>
      </div>
      {data?.items.length ? (
        <ul className="workspace-folder-list">
          {data.items.map((folder) => (
            <li key={folder.id}>
              <button type="button" onClick={() => onOpenFolder(folder.id)}>
                <span aria-hidden="true">▰</span>
                {folder.name}
                <span aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="workspace-empty">No folders in this location.</p>
      )}
    </>
  );
}
