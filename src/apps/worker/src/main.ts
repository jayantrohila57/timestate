import { loadWorkerEnv } from "./env.js";

export function main(): void {
  const env = loadWorkerEnv();
  console.log(env.WORKER_MESSAGE);
}
