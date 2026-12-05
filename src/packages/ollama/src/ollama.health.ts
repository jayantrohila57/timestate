import type { OllamaClient } from "./ollama.types.js";

export async function pingOllama(client: OllamaClient): Promise<void> {
  const response = await fetch(`${client.baseUrl}/api/tags`);
  if (!response.ok) {
    throw new Error(`Ollama /api/tags returned ${response.status}`);
  }
}
