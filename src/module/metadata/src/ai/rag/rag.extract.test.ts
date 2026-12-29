import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { chunksFromOcr, extractDocument } from "./rag.extract.js";

const fixture = async (name: string) =>
  new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
describe("bounded document extraction", () => {
  it("preserves workbook sheet labels, row positions and cell strings", async () => {
    const result = await extractDocument("xlsx", await fixture("workbook.xlsx"));
    expect(result.state).toBe("completed");
    if (result.state !== "completed") return;
    expect(result.chunks[0]?.content).toContain('Sheet "Financial data"; row 1:');
    expect(result.chunks[0]?.content).toContain("Bank Account Statement");
    expect(result.chunks.every((x) => x.page === null)).toBe(true);
  });
  it("renders scanned pages, retaining their page number", async () => {
    const result = await extractDocument("pdf", await fixture("scanned.pdf"));
    expect(result.state).toBe("ocr_required");
    if (result.state !== "ocr_required") return;
    expect(result.chunks).toEqual([]);
    expect(result.images).toHaveLength(1);
    expect(result.images[0]?.page).toBe(1);
    expect(result.images[0]?.bytes.slice(0, 4)).toEqual(Uint8Array.from([137, 80, 78, 71]));
  });
  it("keeps digital text and asks OCR for only scanned pages in a mixed PDF", async () => {
    const result = await extractDocument("pdf", await fixture("mixed.pdf"));
    expect(result.state).toBe("ocr_required");
    if (result.state !== "ocr_required") return;
    expect(result.chunks.map((x) => x.page)).toContain(1);
    expect(result.images.map((x) => x.page)).toEqual([2]);
  });
  it("passes image bytes without claiming recognized text", async () => {
    const content = await fixture("image.png");
    const result = await extractDocument("png", content);
    expect(result).toMatchObject({
      state: "ocr_required",
      chunks: [],
      images: [{ page: null, mimeType: "image/png", bytes: content }],
    });
  });
  it("retains OCR page and row positions", () => {
    const result = chunksFromOcr("Bank statement\nOpening balance 1000", 2);
    expect(result).toMatchObject({
      state: "completed",
      chunks: [{ page: 2, rowStart: 1, rowEnd: 2 }],
    });
  });
  it("blocks unsupported legacy workbooks rather than inventing rows", async () => {
    expect(await extractDocument("xls", new Uint8Array([1, 2, 3]))).toEqual({
      state: "blocked",
      reasonCode: "UNSUPPORTED_PARSER",
    });
  });
});
