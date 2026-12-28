import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { getTimestateApiRuntime } from "@/runtime/runtime.client";
import { startServer } from "@/server";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function main(): void {
  startServer(getTimestateApiRuntime({ rootDir: appRoot }));
}
