import { maxInlineBytes } from "@timestate/module-private-files/schemas";

type PdfParser = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
export type PasswordPreflight = "encrypted" | "unencrypted" | "unknown";
async function loadBrowserParser(): Promise<PdfParser> {
  const [parser, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  parser.GlobalWorkerOptions.workerSrc = worker.default;
  return parser;
}
/** No password guessing, rendering, text extraction or network fetch; the PDF parser alone confirms password requirement. */
export async function inspectPdfPassword(
  file: File,
  signal: AbortSignal,
  loadParser: () => Promise<PdfParser> = loadBrowserParser,
): Promise<PasswordPreflight> {
  // Keep the known format scope narrow: PDF.js is not a parser for other protected formats.
  if (file.size <= 0 || file.size > maxInlineBytes || signal.aborted) return "unknown";
  const bounded = AbortSignal.any([signal, AbortSignal.timeout(10_000)]);
  try {
    const prefix = new TextDecoder().decode(await file.slice(0, 1024).arrayBuffer());
    if (!prefix.includes("%PDF-") || bounded.aborted) return "unknown";
    const parser = await loadParser();
    if (bounded.aborted) return "unknown";
    const data = new Uint8Array(await file.arrayBuffer());
    if (bounded.aborted) return "unknown";
    const task = parser.getDocument({
      data,
      isEvalSupported: false,
      disableFontFace: true,
      useSystemFonts: false,
      stopAtErrors: true,
      enableXfa: false,
      useWorkerFetch: false,
    });
    let abort = () => {};
    try {
      const result = await new Promise<PasswordPreflight>((resolve) => {
        abort = () => resolve("unknown");
        bounded.addEventListener("abort", abort, { once: true });
        task.onPassword = (_callback: unknown, reason: number) => {
          // PDF.js explicitly requests an opening password. Do not supply one in preflight.
          resolve(reason === parser.PasswordResponses.NEED_PASSWORD ? "encrypted" : "unknown");
        };
        void task.promise.then(
          () => resolve("unencrypted"),
          () => resolve("unknown"),
        );
        if (bounded.aborted) abort();
      });
      return bounded.aborted ? "unknown" : result;
    } finally {
      bounded.removeEventListener("abort", abort);
      // Closing the loading task also terminates pending password worker work.
      void task.destroy().catch(() => {});
    }
  } catch {
    return "unknown";
  }
}
