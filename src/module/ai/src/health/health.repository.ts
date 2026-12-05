import type { OllamaClient } from "@timestate/packages-ollama";
import { pingOllama } from "@timestate/packages-ollama";

export const healthRepository = {
  async ping(ollama: OllamaClient): Promise<void> {
    await pingOllama(ollama);
  },
};
