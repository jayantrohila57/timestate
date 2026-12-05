import { loadWorkerEnv } from "./env.js";
import { createWorkerServer } from "./server.js";

export function main(): void {
  const env = loadWorkerEnv();
  createWorkerServer(env).listen(env.PORT);
  console.log(env.WORKER_MESSAGE);
}
