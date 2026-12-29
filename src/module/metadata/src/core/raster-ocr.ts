import type { RagExtractionResult } from "../ai/rag/rag.contracts.js";

const maxInputBytes = 10 * 1024 * 1024;
const maxOutputBytes = 4 * 1024 * 1024;
const maxPixels = 16_000_000;
const png = (bytes: Uint8Array): RagExtractionResult =>
  bytes.byteLength > maxOutputBytes
    ? { state: "blocked", reasonCode: "DOCUMENT_LIMIT" }
    : {
        state: "ocr_required",
        chunks: [],
        images: [{ page: null, mimeType: "image/png", bytes: new Uint8Array(bytes) }],
      };

function supportedSignature(kind: "tiff" | "gif", bytes: Uint8Array) {
  const signature = Buffer.from(bytes.subarray(0, 6)).toString("hex");
  return kind === "gif"
    ? signature === "474946383761" || signature === "474946383961"
    : signature.startsWith("49492a00") || signature.startsWith("4d4d002a");
}

// Restrict the BMP decoder to uncompressed Windows RGB bitmaps. Validate every
// offset, stride and dimension before allocating the output buffer.
function decodeBitmap(bytes: Uint8Array) {
  if (bytes.byteLength < 54 || bytes[0] !== 0x42 || bytes[1] !== 0x4d)
    return { state: "failed", reasonCode: "IMAGE_PARSE_FAILED" } as const;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = view.getUint32(10, true);
  const header = view.getUint32(14, true);
  const width = view.getInt32(18, true);
  const signedHeight = view.getInt32(22, true);
  const height = Math.abs(signedHeight);
  const depth = view.getUint16(28, true);
  if (
    header < 40 ||
    view.getUint16(26, true) !== 1 ||
    ![24, 32].includes(depth) ||
    view.getUint32(30, true) !== 0
  )
    return { state: "blocked", reasonCode: "UNSUPPORTED_IMAGE_VARIANT" } as const;
  if (width <= 0 || height <= 0 || offset < 14 + header || offset > bytes.byteLength)
    return { state: "failed", reasonCode: "IMAGE_PARSE_FAILED" } as const;
  if (width * height > maxPixels)
    return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" } as const;
  const pixelBytes = depth / 8;
  const stride = Math.ceil((width * pixelBytes) / 4) * 4;
  if (offset + stride * height > bytes.byteLength)
    return { state: "failed", reasonCode: "IMAGE_PARSE_FAILED" } as const;
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    const source = offset + (signedHeight > 0 ? height - 1 - y : y) * stride;
    for (let x = 0; x < width; x++) {
      const from = source + x * pixelBytes;
      const to = (y * width + x) * 3;
      data[to] = bytes[from + 2] ?? 0;
      data[to + 1] = bytes[from + 1] ?? 0;
      data[to + 2] = bytes[from] ?? 0;
    }
  }
  return { state: "ready", width, height, data } as const;
}

export async function prepareRasterOcr(
  kind: "tiff" | "gif" | "bmp",
  bytes: Uint8Array,
): Promise<RagExtractionResult> {
  if (bytes.byteLength > maxInputBytes) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
  try {
    const { default: sharp } = await import("sharp");
    // This is a dedicated extraction worker. No SVG, PDF, URL or file loaders.
    sharp.block({ operation: ["VipsForeignLoad"] });
    sharp.unblock({
      operation: [
        "VipsForeignLoadTiffBuffer",
        "VipsForeignLoadNsgifBuffer",
        "VipsForeignLoadGifBuffer",
      ],
    });
    if (kind === "bmp") {
      const decoded = decodeBitmap(bytes);
      if (decoded.state !== "ready") return decoded;
      return png(
        await sharp(decoded.data, {
          raw: { width: decoded.width, height: decoded.height, channels: 3 },
        })
          .png()
          .toBuffer(),
      );
    }
    if (!supportedSignature(kind, bytes))
      return { state: "failed", reasonCode: "IMAGE_PARSE_FAILED" };
    const image = sharp(bytes, { pages: 1, limitInputPixels: maxPixels, failOn: "warning" });
    const metadata = await image.metadata();
    if (metadata.format !== kind || !metadata.width || !metadata.height)
      return { state: "failed", reasonCode: "IMAGE_PARSE_FAILED" };
    if (metadata.width * metadata.height > maxPixels)
      return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    // Never silently omit pages or frames from a financial document.
    if ((metadata.pages ?? 1) !== 1)
      return { state: "blocked", reasonCode: "UNSUPPORTED_IMAGE_VARIANT" };
    return png(await image.autoOrient().flatten({ background: "#fff" }).png().toBuffer());
  } catch (error) {
    return error instanceof Error && /pixel limit/i.test(error.message)
      ? { state: "blocked", reasonCode: "DOCUMENT_LIMIT" }
      : { state: "failed", reasonCode: "IMAGE_PARSE_FAILED" };
  }
}
