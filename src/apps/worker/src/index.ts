import { main } from "./main.js";

void main().catch((err: unknown) => {
  // biome-ignore lint/suspicious/noConsole: fatal startup error on app entrypoint
  console.error(err);
  process.exit(1);
});
