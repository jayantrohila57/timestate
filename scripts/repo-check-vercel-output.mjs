import { readFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const root = read("../.vercel/output/config.json");
const api = read("../.vercel/output/services/api/functions/index.func/.vc-config.json");
const jobs = read("../.vercel/output/services/jobs/functions/index.func/.vc-config.json");
if (
  !(api.handler && jobs.handler) ||
  jobs.maxDuration !== 300 ||
  !jobs.triggers?.some(
    (trigger) =>
      trigger.type === "queue/v2beta" && trigger.topic === "timestate-import-workflow-v1",
  )
) {
  throw new Error("Missing API or private queue function packaging");
}
if (root.routes.some((route) => route.destination?.service === "jobs")) {
  throw new Error("Queue function must remain private");
}
const workerFiles = Object.keys(jobs.filePathMap ?? {});
for (const required of [
  "/core/private-files.metadata-worker.js",
  "/ai/rag/rag.worker.js",
  "/legacy/build/pdf.worker.mjs",
  "/core/pdf-runtime.js",
  "/core/legacy-workbook.js",
  "/core/raster-ocr.js",
  "/xlsx/xlsx.mjs",
  "/sharp/dist/index.mjs",
  "/@napi-rs/canvas/js-binding.js",
]) {
  if (!workerFiles.some((file) => file.endsWith(required))) {
    throw new Error(`Missing isolated parser runtime asset: ${required}`);
  }
}
// Local builds trace the host platform; hosted Vercel builds trace Linux.
const sharpPlatform = `${process.platform}-${jobs.architecture ?? process.arch}`;
const nativeSharp = workerFiles.some(
  (file) => file.includes(`/@img/sharp-${sharpPlatform}/lib/`) && file.endsWith(".node"),
);
const nativeVips = workerFiles.some(
  (file) =>
    file.includes(`/@img/sharp-libvips-${sharpPlatform}/lib/libvips-cpp`) &&
    (file.endsWith(".dylib") || /\.so(?:\.|$)/u.test(file)),
);
if (!(nativeSharp && nativeVips)) {
  throw new Error(`Missing isolated raster native runtime assets for ${sharpPlatform}`);
}
console.log(
  "Vercel backend output: API, private queue trigger and isolated parser workers verified",
);
