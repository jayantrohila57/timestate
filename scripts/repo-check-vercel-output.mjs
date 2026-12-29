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
console.log("Vercel backend output: API and private queue trigger verified");
