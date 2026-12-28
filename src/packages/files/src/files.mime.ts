import mime from "mime-types";

import { normalizeExtension } from "./files.extension.js";

/** Lowercase primary type and preserve parameters (e.g. charset). */
export function normalizeMimeType(mime: string): string | null {
  const cleaned = mime.trim().toLowerCase();
  if (cleaned.length === 0 || !cleaned.includes("/")) {
    return null;
  }
  const semicolon = cleaned.indexOf(";");
  const primary = semicolon === -1 ? cleaned : cleaned.slice(0, semicolon).trim();
  if (primary.length === 0) {
    return null;
  }
  const params = semicolon === -1 ? "" : cleaned.slice(semicolon);
  return `${primary}${params}`;
}

export function mimeFromExtension(extension: string): string | null {
  const ext = normalizeExtension(extension);
  if (ext.length === 0) {
    return null;
  }
  const lookedUp = mime.lookup(ext);
  return lookedUp === false ? null : lookedUp;
}

export function extensionFromMimeType(mimeType: string): string | null {
  const normalized = normalizeMimeType(mimeType);
  if (normalized === null) {
    return null;
  }
  const ext = mime.extension(normalized);
  return ext === false ? null : ext;
}

export function isAllowedMimeType(mimeType: string, allowed: readonly string[]): boolean {
  const normalized = normalizeMimeType(mimeType);
  if (normalized === null) {
    return false;
  }
  const allowSet = new Set(
    allowed.map((m) => normalizeMimeType(m)).filter((m): m is string => m !== null),
  );
  return allowSet.has(normalized);
}
