import {
  FileType,
  type FileTypeProps,
  getFileType,
} from "@timestate/packages-ui/components/file-type";

export type ExplorerFileIconProps = Omit<FileTypeProps, "type"> & {
  name?: string | null | undefined;
  mimeType?: string | null | undefined;
  kind?: "file" | "folder";
};

/** File name is authoritative when it provides a format; MIME fills an absent format. */
export function resolveExplorerFileType({
  name,
  mimeType,
  kind,
}: Pick<ExplorerFileIconProps, "name" | "mimeType" | "kind">) {
  if (kind === "folder") return "folder";
  const resolved = getFileType(name ?? "");
  return resolved === "empty" && mimeType ? getFileType(mimeType) : resolved;
}

export function ExplorerFileIcon({
  name,
  mimeType,
  kind = "file",
  size = "mini",
  ...props
}: ExplorerFileIconProps) {
  return (
    <FileType type={resolveExplorerFileType({ name, mimeType, kind })} size={size} {...props} />
  );
}
