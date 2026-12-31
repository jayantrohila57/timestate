import { useId, useState } from "react";

import { TextField } from "@timestate/feature-field-kit";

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
      <TextField
        label="New folder"
        id={inputId}
        placeholder="Folder name"
        value={name}
        onValueChange={setName}
        required
        maxLength={200}
      />
      <button className="workspace-button" disabled={creating || !name.trim()} type="submit">
        {creating ? "Creating…" : "Create"}
      </button>
    </form>
  );
}
