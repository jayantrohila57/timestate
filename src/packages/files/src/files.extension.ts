/** Strip leading dots and lowercase (e.g. `.PNG` → `png`). */
export function normalizeExtension(extension: string): string {
  return extension.trim().replace(/^\.+/, "").toLowerCase();
}

/** Extension from a file name, without dot, or empty string. */
export function extractExtension(fileName: string): string {
  const base = fileName.trim().split(/[/\\]/).pop() ?? fileName;
  const lastDot = base.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === base.length - 1) {
    return "";
  }
  return normalizeExtension(base.slice(lastDot + 1));
}

export function isAllowedExtension(extension: string, allowed: readonly string[]): boolean {
  const normalized = normalizeExtension(extension);
  if (normalized.length === 0) {
    return false;
  }
  const allowSet = new Set(allowed.map((ext) => normalizeExtension(ext)));
  return allowSet.has(normalized);
}
