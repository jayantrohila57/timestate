import type { OllamaClient } from "./ollama.types.js";

import { ERROR_CODES, type Result, toProblem, tryAsync } from "@timestate/packages-errors";

export async function pingOllama(client: OllamaClient): Promise<Result<void>> {
  return tryAsync(
    async () => {
      const response = await fetch(`${client.baseUrl}/api/tags`);
      if (!response.ok) {
        throw new Error(`Ollama /api/tags returned ${response.status}`);
      }
    },
    (err) => toProblem(ERROR_CODES.OLLAMA_PING_FAILED, "ollama ping failed", err),
  );
}
