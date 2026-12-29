import type { Canvas, SKRSContext2D } from "@napi-rs/canvas";

type CanvasEntry = { canvas: Canvas | null; context: SKRSContext2D | null };

// Resolve the native module from our workspace, rather than depending on PDF.js
// runtime createRequire() discovery (which serverless file tracing can miss).
export async function loadPdfRuntime() {
  const native = await import("@napi-rs/canvas");
  for (const [name, value] of Object.entries({
    DOMMatrix: native.DOMMatrix,
    ImageData: native.ImageData,
    Path2D: native.Path2D,
  })) {
    if (!(name in globalThis))
      Object.defineProperty(globalThis, name, { value, configurable: true });
  }
  await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");

  class CanvasFactory {
    create(width: number, height: number): CanvasEntry {
      const canvas = native.createCanvas(width, height);
      return { canvas, context: canvas.getContext("2d") };
    }
    reset(entry: CanvasEntry, width: number, height: number) {
      if (!entry.canvas) throw new Error("Canvas is not specified");
      entry.canvas.width = width;
      entry.canvas.height = height;
    }
    destroy(entry: CanvasEntry) {
      if (!entry.canvas) return;
      entry.canvas.width = 0;
      entry.canvas.height = 0;
      entry.canvas = null;
      entry.context = null;
    }
  }
  return { getDocument, CanvasFactory, createCanvas: native.createCanvas };
}
