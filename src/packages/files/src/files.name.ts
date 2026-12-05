import sanitize from "sanitize-filename";

/** Remove path segments and unsafe characters from a client-provided name. */
export function sanitizeFileName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return "file";
  }
  const base = trimmed.split(/[/\\]/).pop() ?? trimmed;
  const cleaned = sanitize(base);
  return cleaned.length > 0 ? cleaned : "file";
}
