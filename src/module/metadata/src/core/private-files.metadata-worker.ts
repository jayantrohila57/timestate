import type { MetadataResult } from "../schema/metadata.schema.js";

import { parentPort, workerData } from "node:worker_threads";

import { isOle, validText } from "@timestate/module-private-files";

type Work = { kind: string; body: Uint8Array };
const work = workerData as Work;
const bytes = new Uint8Array(work.body);
const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
function positiveSize(width: number, height: number) {
  if (width > 0 && height > 0 && width <= 1_000_000 && height <= 1_000_000)
    return { width, height };
  return {};
}
function jpegSize() {
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    const length = view.getUint16(offset + 2);
    if (
      marker !== undefined &&
      [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(
        marker,
      )
    )
      return positiveSize(view.getUint16(offset + 7), view.getUint16(offset + 5));
    if (length < 2) break;
    offset += length + 2;
  }
  return {};
}
async function inspect(): Promise<MetadataResult> {
  if (work.kind === "pdf") {
    // Explicit dependency keeps PDF.js fake-worker module in the serverless trace.
    await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = getDocument({
      data: bytes,
      isEvalSupported: false,
      disableFontFace: true,
      useSystemFonts: false,
    });
    try {
      const doc = await task.promise;
      let textPages = 0;
      const count = Math.min(doc.numPages, 50);
      for (let i = 1; i <= count; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        if (content.items.some((item) => "str" in item && item.str.trim().length > 0)) textPages++;
        page.cleanup();
      }
      const textLayer = textPages === 0 ? "scanned" : textPages === count ? "digital" : "mixed";
      return {
        status: count === doc.numPages ? "ready" : "partial",
        details: {
          formatConfirmed: true,
          pageCount: doc.numPages,
          encrypted: (await doc.getPermissions()) !== null,
          inspectedPages: count,
          textLayer,
          note: "Text-layer heuristic only; absent text may indicate scanned or blank pages.",
        },
      };
    } catch (error) {
      if (error instanceof Error && error.name === "PasswordException")
        return {
          status: "password_required",
          details: { formatConfirmed: true, encrypted: true, textLayer: "unknown" },
        };
      return {
        status: "failed",
        details: {
          formatConfirmed: false,
          encrypted: null,
          textLayer: "unknown",
          note: "PDF parser could not read the file.",
        },
      };
    } finally {
      await task.destroy();
    }
  }
  if (work.kind === "txt" || work.kind === "csv") {
    const text = validText(bytes);
    return text === undefined
      ? { status: "failed", details: { formatConfirmed: false, note: "Invalid UTF-8" } }
      : {
          status: "ready",
          details: {
            formatConfirmed: true,
            lineCount: text.length ? text.split(/\r\n|\n|\r/u).length : 0,
            characterCount: [...text].length,
          },
        };
  }
  if (work.kind === "xlsx" && isOle(bytes))
    return {
      status: "password_required",
      details: {
        formatConfirmed: false,
        encrypted: null,
        note: "OLE container may be an encrypted XLSX workbook; encryption not confirmed.",
      },
    };
  if (work.kind === "xls")
    return {
      status: "partial",
      details: {
        formatConfirmed: false,
        encrypted: null,
        note: "OLE signature confirmed; workbook-specific parsing is pending.",
      },
    };
  if (work.kind === "xlsx")
    return {
      status: "partial",
      details: {
        formatConfirmed: true,
        encrypted: null,
        note: "OOXML workbook signature confirmed; worksheet parsing is pending.",
      },
    };
  let size: { width?: number; height?: number } = {};
  if (bytes.length >= 26 && work.kind === "png")
    size = positiveSize(view.getUint32(16), view.getUint32(20));
  else if (bytes.length >= 10 && work.kind === "gif")
    size = positiveSize(view.getUint16(6, true), view.getUint16(8, true));
  else if (bytes.length >= 26 && work.kind === "bmp")
    size = positiveSize(view.getInt32(18, true), Math.abs(view.getInt32(22, true)));
  else if (work.kind === "jpeg") size = jpegSize();
  return {
    status: size.width !== undefined ? "ready" : "partial",
    details: {
      formatConfirmed: true,
      ...size,
      ...(size.width === undefined
        ? {
            note: "Image signature confirmed; dimensions not available from bounded header inspection.",
          }
        : {}),
    },
  };
}

try {
  parentPort?.postMessage(await inspect());
} catch {
  parentPort?.postMessage({
    status: "failed",
    details: { formatConfirmed: false, note: "Bounded parser failed." },
  } satisfies MetadataResult);
}
