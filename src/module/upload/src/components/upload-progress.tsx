import type { z } from "zod";
import type { uploadRecord } from "../schema/upload.schema.js";

export type UploadRecord = z.infer<typeof uploadRecord>;

export function UploadProgress({
  upload,
  uploading,
  onCancel,
}: {
  upload: UploadRecord;
  uploading: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="workspace-upload-progress" role="status">
      <div>
        <strong>{upload.fileName}</strong>
        <span>
          {upload.percentage}% · {upload.status}
        </span>
      </div>
      <progress max={100} value={upload.percentage} />
      {!uploading && ["initiated", "uploading"].includes(upload.status) && (
        <button className="workspace-button" type="button" onClick={onCancel}>
          Cancel incomplete upload
        </button>
      )}
    </div>
  );
}
