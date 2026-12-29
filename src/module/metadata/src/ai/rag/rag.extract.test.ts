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
  it("extracts actual legacy workbook rows without evaluating formulas", async () => {
    const result = await extractDocument("xls", await fixture("workbook.xls"));
    expect(result.state).toBe("completed");
    if (result.state !== "completed") return;
    expect(result.chunks[0]?.content).toContain('Sheet "Financial data"; row 1:');
    expect(result.chunks[0]?.content).toContain("Bank Account Statement");
    expect(result.chunks[0]?.content).toContain("Mock Horizon Bank");
    expect(result.chunks.every((chunk) => chunk.page === null)).toBe(true);
  });
  it("fails malformed legacy workbook bytes instead of inventing rows", async () => {
    expect(await extractDocument("xls", new Uint8Array([1, 2, 3]))).toEqual({
      state: "failed",
      reasonCode: "WORKBOOK_PARSE_FAILED",
    });
  });
  it.each(["tiff", "gif"])("normalizes synthetic %s scans for OCR", async (kind) => {
    const result = await extractDocument(kind, await fixture(`image.${kind}`));
    expect(result.state).toBe("ocr_required");
    if (result.state !== "ocr_required") return;
    expect(result.chunks).toEqual([]);
    expect(result.images).toHaveLength(1);
    expect(result.images[0]?.mimeType).toBe("image/png");
    expect(result.images[0]?.bytes.slice(0, 4)).toEqual(Uint8Array.from([137, 80, 78, 71]));
  });
  it("decodes bottom-up, padded RGB bitmaps without losing pixel colors", async () => {
    const bytes = Buffer.alloc(62);
    bytes.write("BM");
    bytes.writeUInt32LE(bytes.length, 2);
    bytes.writeUInt32LE(54, 10);
    bytes.writeUInt32LE(40, 14);
    bytes.writeInt32LE(1, 18);
    bytes.writeInt32LE(2, 22);
    bytes.writeUInt16LE(1, 26);
    bytes.writeUInt16LE(24, 28);
    bytes.set([0, 0, 255, 0, 255, 0, 0, 0], 54);
    const result = await extractDocument("bmp", bytes);
    expect(result.state).toBe("ocr_required");
    if (result.state !== "ocr_required" || !result.images[0]) return;
    const { default: sharp } = await import("sharp");
    sharp.unblock({ operation: ["VipsForeignLoadPngBuffer"] });
    const decoded = await sharp(result.images[0].bytes).raw().toBuffer();
    expect([...decoded]).toEqual([0, 0, 255, 255, 0, 0]);
    bytes.writeInt32LE(10_000_000, 18);
    expect(await extractDocument("bmp", bytes)).toEqual({
      state: "blocked",
      reasonCode: "DOCUMENT_LIMIT",
    });
    bytes.writeInt32LE(1, 18);
    bytes.writeUInt16LE(8, 28);
    expect(await extractDocument("bmp", bytes)).toEqual({
      state: "blocked",
      reasonCode: "UNSUPPORTED_IMAGE_VARIANT",
    });
  });
  it.each(["gif", "tiff"] as const)(
    "blocks multipage or animated %s without omitting content",
    async (kind) => {
      const { default: sharp } = await import("sharp");
      const image = await sharp(Buffer.from([255, 0, 0, 0, 0, 255]), {
        raw: { width: 1, height: 2, channels: 3, pageHeight: 1 },
      })
        [kind]()
        .toBuffer();
      expect(await extractDocument(kind, image)).toEqual({
        state: "blocked",
        reasonCode: "UNSUPPORTED_IMAGE_VARIANT",
      });
    },
  );
  it("rejects image data mislabeled as another format", async () => {
    expect(await extractDocument("tiff", await fixture("image.gif"))).toEqual({
      state: "failed",
      reasonCode: "IMAGE_PARSE_FAILED",
    });
  });
});
