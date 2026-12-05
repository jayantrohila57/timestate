import { loadWebEnv } from "@/env.js";
import { greet } from "@/lib/greet.js";

export function main(): string {
  loadWebEnv();
  return greet("timestate");
}

void main();
