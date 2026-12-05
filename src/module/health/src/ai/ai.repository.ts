import type { OllamaClient } from "@timestate/packages-ollama";
import { pingOllama } from "@timestate/packages-ollama";

export const aiRepository = {
  async ping(ollama: OllamaClient): Promise<void> {
    await pingOllama(ollama);
  },
};
