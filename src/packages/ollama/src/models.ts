import type { OllamaClient } from "./client.js";

type OllamaTagsResponse = {
  models: Array<{ name: string }>;
};

export async function listOllamaModels(client: OllamaClient): Promise<string[]> {
  const response = await fetch(`${client.baseUrl}/api/tags`);
  if (!response.ok) {
    throw new Error(`Ollama /api/tags returned ${response.status}`);
  }
  const body = (await response.json()) as OllamaTagsResponse;
  return body.models.map((model) => model.name);
}
