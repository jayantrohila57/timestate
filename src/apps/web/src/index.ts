import { loadEnv } from "@timestate/config";
import { greet } from "@/lib/greet.js";

export function main(): string {
  loadEnv();
  return greet("timestate");
}

void main();
