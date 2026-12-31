import { useId } from "react";

import { FileField } from "@timestate/feature-field-kit";

export function UploadPicker({
  uploading,
  onUpload,
}: {
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="workspace-primary workspace-upload-button">
      {uploading ? "Uploading…" : "Upload file"}
      <FileField
        id={id}
        label="Upload file"
        accept=".pdf,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.webp,.tif,.tiff,.bmp,.gif"
        disabled={uploading}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) onUpload(file);
          event.currentTarget.value = "";
        }}
      />
    </label>
  );
}
