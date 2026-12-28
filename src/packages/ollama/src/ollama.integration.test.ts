import { beforeAll, describe, expect, it } from "vitest";

import { isOk } from "@timestate/packages-errors";

import { createOllamaClient } from "./ollama.client.js";
import { OLLAMA_TEST_CHAT_MODEL, OLLAMA_TEST_EMBED_MODEL } from "./ollama.constants.js";
import { pingOllama } from "./ollama.health.js";
import { listOllamaModels } from "./ollama.models.js";

function integrationEnv(name: "OLLAMA_INTEGRATION_URL"): string | undefined {
  return process.env[name];
}

function integrationBaseUrl(): string {
  return integrationEnv("OLLAMA_INTEGRATION_URL") ?? "http://localhost:4006";
}

let integrationEnabled = false;
let client = createOllamaClient({ baseUrl: integrationBaseUrl() });

beforeAll(async () => {
  client = createOllamaClient({ baseUrl: integrationBaseUrl() });
  try {
    const ping = await pingOllama(client);
    integrationEnabled = isOk(ping);
  } catch {
    integrationEnabled = false;
  }
}, 15_000);

describe("Ollama integration", () => {
  it("lists test chat and embed models", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const models = await listOllamaModels(client);
    expect(models).toContain(OLLAMA_TEST_CHAT_MODEL);
    expect(models).toContain(OLLAMA_TEST_EMBED_MODEL);
  });

  it("generates text with the chat model", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const response = await fetch(`${client.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_TEST_CHAT_MODEL,
        prompt: "Reply with only: ok",
        stream: false,
      }),
    });
    expect(response.ok).toBe(true);
    const body = (await response.json()) as { response?: string; done?: boolean };
    expect(body.done).toBe(true);
    expect(body.response?.length).toBeGreaterThan(0);
  }, 60_000);

  it("embeds text with the embedding model", async ({ skip }) => {
    if (!integrationEnabled) {
      skip();
    }

    const response = await fetch(`${client.baseUrl}/api/embed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_TEST_EMBED_MODEL,
        input: "timestate integration probe",
      }),
    });
    expect(response.ok).toBe(true);
    const body = (await response.json()) as { embeddings?: number[][] };
    expect(body.embeddings?.[0]?.length).toBeGreaterThan(0);
  }, 60_000);
});
