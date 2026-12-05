import { loadWebEnv } from "@/env.js";
import { createWebServer } from "@/server.js";

export function main(): void {
  const env = loadWebEnv();
  createWebServer(env).listen(env.PORT);
}

void main();
