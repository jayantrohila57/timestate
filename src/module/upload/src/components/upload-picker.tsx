export function UploadPicker({
  uploading,
  onUpload,
}: {
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  return (
    <label className="workspace-primary workspace-upload-button">
      {uploading ? "Uploading…" : "Upload file"}
      <input
        type="file"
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
