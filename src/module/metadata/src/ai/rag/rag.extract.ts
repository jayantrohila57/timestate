import type { RagChunk, RagExtractionResult } from "./rag.contracts.js";

import { isOle, validText } from "@timestate/module-private-files";

import { parseLegacyWorkbook } from "../../core/legacy-workbook.js";
import { loadPdfRuntime } from "../../core/pdf-runtime.js";
import { prepareRasterOcr } from "../../core/raster-ocr.js";

const maxRows = 100_000;
const maxChunks = 2000;
const targetLength = 800;
type SourceRow = { text: string; row: number; page: number | null };

export function chunkRows(rows: SourceRow[]): RagExtractionResult {
  const chunks: RagChunk[] = [];
  let current: RagChunk | undefined;

  for (const row of rows) {
    const text = row.text.trim();
    if (!text) continue;
    for (let offset = 0; offset < text.length; offset += targetLength) {
      const part = text.slice(offset, offset + targetLength);
      if (
        !current ||
        current.page !== row.page ||
        current.content.length + part.length + 1 > targetLength
      ) {
        if (current) chunks.push(current);
        current = { page: row.page, rowStart: row.row, rowEnd: row.row, content: part };
      } else {
        current.content += `\n${part}`;
        current.rowEnd = row.row;
      }
      if (chunks.length >= maxChunks) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    }
  }
  if (current) chunks.push(current);
  return chunks.length
    ? { state: "completed", chunks }
    : { state: "blocked", reasonCode: "NO_USABLE_TEXT" };
}

// Keep original CSV records intact, including quoted multiline cells. No guesses about columns.
export function csvRecords(text: string): string[] | undefined {
  const rows: string[] = [];
  let quoted = false;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted && (char === "\r" || char === "\n")) {
      rows.push(text.slice(start, i));
      if (char === "\r" && text[i + 1] === "\n") i++;
      start = i + 1;
      if (rows.length > maxRows) return undefined;
    }
  }
  if (quoted) return undefined;
  if (start < text.length) rows.push(text.slice(start));
  return rows;
}

type PositionedText = { x: number; y: number; height: number; text: string };
function pdfRows(items: PositionedText[], page: number): SourceRow[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: PositionedText[][] = [];
  for (const item of sorted) {
    const line = lines.at(-1);
    const first = line?.[0];
    if (
      first &&
      line &&
      Math.abs(first.y - item.y) <= Math.max(1.5, Math.min(first.height, item.height) * 0.25)
    )
      line.push(item);
    else lines.push([item]);
  }
  return lines.map((line, index) => ({
    page,
    row: index + 1,
    text: line
      .sort((a, b) => a.x - b.x)
      .map((item) => item.text)
      .join(" "),
  }));
}

async function extractPdf(bytes: Uint8Array, password?: string): Promise<RagExtractionResult> {
  const { getDocument, CanvasFactory, createCanvas } = await loadPdfRuntime();
  const task = getDocument({
    data: new Uint8Array(bytes),
    CanvasFactory,
    ...(password === undefined ? {} : { password }),
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 250) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    const rows: SourceRow[] = [];
    const images: { page: number; mimeType: "image/png"; bytes: Uint8Array<ArrayBuffer> }[] = [];
    for (let page = 1; page <= doc.numPages; page++) {
      const pdfPage = await doc.getPage(page);
      const content = await pdfPage.getTextContent();
      const items = content.items.flatMap((item) => {
        if (!("str" in item && item.str.trim())) return [];
        const x = item.transform[4];
        const y = item.transform[5];
        return typeof x === "number" && typeof y === "number"
          ? [{ x, y, height: item.height, text: item.str }]
          : [];
      });
      if (!items.length) {
        if (images.length >= 12) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
        const base = pdfPage.getViewport({ scale: 1 });
        const viewport = pdfPage.getViewport({
          scale: Math.min(2.5, 1800 / Math.max(base.width, base.height)),
        });
        const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        await pdfPage.render({
          canvas: null,
          canvasContext: canvas.getContext("2d") as unknown as CanvasRenderingContext2D,
          viewport,
          annotationMode: 0,
        }).promise;
        const image = canvas.toBuffer("image/png");
        if (image.byteLength > 4 * 1024 * 1024)
          return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
        images.push({ page, mimeType: "image/png", bytes: new Uint8Array(image) });
      } else rows.push(...pdfRows(items, page));
      pdfPage.cleanup();
      if (rows.length > maxRows) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    }
    const digital = chunkRows(rows);
    if (images.length) {
      if (digital.state === "blocked" && digital.reasonCode !== "NO_USABLE_TEXT") return digital;
      return {
        state: "ocr_required",
        chunks: digital.state === "completed" ? digital.chunks : [],
        images,
      };
    }
    return digital;
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException")
      return {
        state: "blocked",
        reasonCode: password === undefined ? "PASSWORD_REQUIRED" : "PASSWORD_INVALID",
      };
    return { state: "failed", reasonCode: "PDF_PARSE_FAILED" };
  } finally {
    await task.destroy();
  }
}
async function extractWorkbook(bytes: Uint8Array): Promise<RagExtractionResult> {
  try {
    const { default: readXlsxFile } = await import("read-excel-file/node");
    const sheets = await readXlsxFile(bytes, {
      parseNumber: (value) => value,
      trim: false,
      worker: false,
    });
    const chunks: RagChunk[] = [];
    let rowCount = 0;
    if (sheets.length > 100) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    for (const sheet of sheets) {
      rowCount += sheet.data.length;
      if (rowCount > maxRows) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
      const rows = sheet.data.flatMap((cells, index) => {
        if (cells.every((cell) => cell === null || cell === "")) return [];
        const values = cells.map((cell) => (cell instanceof Date ? cell.toISOString() : cell));
        return [
          {
            text: `Sheet ${JSON.stringify(sheet.sheet)}; row ${index + 1}: ${JSON.stringify(values)}`,
            row: index + 1,
            page: null,
          },
        ];
      });
      const result = chunkRows(rows);
      if (result.state === "completed") chunks.push(...result.chunks);
      else if (result.state === "blocked" && result.reasonCode !== "NO_USABLE_TEXT") return result;
      if (chunks.length > maxChunks) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    }
    return chunks.length
      ? { state: "completed", chunks }
      : { state: "blocked", reasonCode: "NO_USABLE_TEXT" };
  } catch {
    return { state: "failed", reasonCode: "WORKBOOK_PARSE_FAILED" };
  }
}
async function extractLegacyWorkbook(bytes: Uint8Array): Promise<RagExtractionResult> {
  const parsed = await parseLegacyWorkbook(bytes);
  if (parsed.state !== "completed") return parsed;
  const chunks: RagChunk[] = [];
  for (const sheet of parsed.sheets) {
    const result = chunkRows(
      sheet.rows.map(({ row, values }) => ({
        row,
        page: null,
        text: `Sheet ${JSON.stringify(sheet.name)}; row ${row}: ${JSON.stringify(values)}`,
      })),
    );
    if (result.state === "completed") chunks.push(...result.chunks);
    else if (result.state === "blocked" && result.reasonCode !== "NO_USABLE_TEXT") return result;
    if (chunks.length > maxChunks) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
  }
  return chunks.length
    ? { state: "completed", chunks }
    : { state: "blocked", reasonCode: "NO_USABLE_TEXT" };
}

export function chunksFromOcr(text: string, page: number | null) {
  return chunkRows(
    text.split(/\r\n|\n|\r/u).map((line, index) => ({ text: line, row: index + 1, page })),
  );
}
export async function extractDocument(
  kind: string,
  bytes: Uint8Array,
  password?: string,
): Promise<RagExtractionResult> {
  if (kind === "pdf") return extractPdf(bytes, password);
  if (kind === "xlsx" && isOle(bytes))
    return { state: "blocked", reasonCode: "POSSIBLY_ENCRYPTED_WORKBOOK" };
  if (kind === "xlsx") return extractWorkbook(bytes);
  if (kind === "xls") return extractLegacyWorkbook(bytes);
  if (kind === "jpeg" || kind === "png" || kind === "webp") {
    if (bytes.byteLength > 4 * 1024 * 1024)
      return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    return {
      state: "ocr_required",
      chunks: [],
      images: [{ page: null, mimeType: `image/${kind}`, bytes: new Uint8Array(bytes) }],
    };
  }
  if (kind === "tiff" || kind === "bmp" || kind === "gif") return prepareRasterOcr(kind, bytes);
  if (kind !== "txt" && kind !== "csv")
    return { state: "blocked", reasonCode: "UNSUPPORTED_PARSER" };
  const text = validText(bytes);
  if (text === undefined) return { state: "failed", reasonCode: "INVALID_TEXT" };
  const rows = kind === "csv" ? csvRecords(text) : text.split(/\r\n|\n|\r/u);
  if (!rows || rows.length > maxRows)
    return { state: "blocked", reasonCode: "INVALID_OR_OVERSIZED_ROWS" };
  return chunkRows(rows.map((text, index) => ({ text, page: null, row: index + 1 })));
}
