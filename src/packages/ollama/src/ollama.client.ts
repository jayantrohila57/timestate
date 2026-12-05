import type { CreateOllamaClientOptions, OllamaClient } from "./ollama.types.js";

export function createOllamaClient(options: CreateOllamaClientOptions): OllamaClient {
  const baseUrl = options.baseUrl.replace(/\/$/, "");
  return { baseUrl };
}
