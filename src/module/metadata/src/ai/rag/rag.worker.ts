import { parentPort, workerData } from "node:worker_threads";

import { extractDocument } from "./rag.extract.js";

const work = workerData as { kind: string; bytes: Uint8Array; password?: string };
try {
  parentPort?.postMessage(await extractDocument(work.kind, work.bytes, work.password));
} catch {
  parentPort?.postMessage({ state: "failed", reasonCode: "PARSER_FAILED" });
}
