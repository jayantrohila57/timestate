import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getApiHostRuntime } from "@timestate/feature/api-host";
import { startServer } from "@/server";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function main(): void {
  startServer(getApiHostRuntime({ rootDir: appRoot }));
}
