import { useId, useState } from "react";

export function FolderCreateForm({
  creating,
  onCreate,
}: {
  creating: boolean;
  onCreate: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const inputId = useId();
  return (
    <form
      className="workspace-folder-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) {
          onCreate(name.trim());
          setName("");
        }
      }}
    >
      <label htmlFor={inputId}>New folder</label>
      <input
        id={inputId}
        placeholder="Folder name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
        maxLength={200}
      />
      <button className="workspace-button" disabled={creating || !name.trim()} type="submit">
        {creating ? "Creating…" : "Create"}
      </button>
    </form>
  );
}
