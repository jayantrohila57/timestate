import type { Result } from "@timestate/packages-errors";
import type { OllamaClient } from "@timestate/packages-ollama";

import { pingOllama } from "@timestate/packages-ollama";

export const aiRepository = {
  ping(ollama: OllamaClient): Promise<Result<void>> {
    return pingOllama(ollama);
  },
};
