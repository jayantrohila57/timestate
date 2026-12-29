import type { Db } from "@timestate/packages-db";

import { readFile } from "node:fs/promises";

import { GatewayRateLimitError } from "@ai-sdk/gateway";
import { APICallError, embedMany, generateText } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { finishUserAiCall, getUserAiPreference, reserveUserAiCall } from "@timestate/packages-db";
import { classifyLocalOllama, embedLocalOllama } from "@timestate/packages-ollama";

import {
  aiProviderAvailability,
  defaultAiProvider,
  providerRateLimitSeconds,
  resolveAiProvider,
} from "./provider.service.js";

vi.mock("ai", async (original) => ({
  ...(await original<typeof import("ai")>()),
  embedMany: vi.fn(),
  generateText: vi.fn(),
}));
vi.mock("@timestate/packages-db", () => ({
  finishUserAiCall: vi.fn(),
  getUserAiPreference: vi.fn(),
  reserveUserAiCall: vi.fn(),
  getUserAiCredentialSealed: vi.fn().mockResolvedValue(null),
}));
vi.mock("./provider.credentials.js", () => ({
  readAiCredential: vi.fn().mockResolvedValue(null),
  getAiCredentialStatus: vi.fn(),
}));
vi.mock("@timestate/packages-ollama", async (original) => {
  const mod = await original<typeof import("@timestate/packages-ollama")>();
  return { ...mod, embedLocalOllama: vi.fn(), classifyLocalOllama: vi.fn() };
});
const context = {
  database: {} as Db,
  ollama: { baseUrl: "http://127.0.0.1:11434" },
  env: {
    AI_GATEWAY_API_KEY: "synthetic-gateway-key",
    GOOGLE_GENERATIVE_AI_API_KEY: "synthetic-google-key",
  },
};
const vector = Array.from({ length: 768 }, (_, i) => (i + 1) / 768);
const classification = {
  candidate: "bank_accounts",
  description: "Bank Accounts",
  text: "Synthetic bank account statement",
  workflowId: "test-batch",
  itemId: "test-item",
};
afterEach(() => vi.unstubAllGlobals());
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(embedMany).mockReset();
  vi.mocked(generateText).mockReset();
  vi.mocked(reserveUserAiCall).mockResolvedValue("reserved");
});
describe("shared AI provider dispatch", () => {
  it("shows credential presence without exposing credentials", () => {
    expect(aiProviderAvailability(context.env)).toEqual({
      ollama: true,
      google: true,
      gateway: true,
    });
  });
  it("defaults production to Gateway and blocks unpaid Google/private inference", async () => {
    const env = {
      ...context.env,
      NODE_ENV: "production",
      AI_SHARED_CLOUD_ENABLED: "true",
      AI_PROVIDER_DEFAULT: "gateway",
      AI_GOOGLE_PRIVATE_DATA_ALLOWED: "false",
    };
    expect(defaultAiProvider(env)).toBe("gateway");
    expect(defaultAiProvider({ NODE_ENV: "development" })).toBe("ollama");
    expect(aiProviderAvailability(env)).toEqual({ ollama: false, gateway: true, google: false });
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "google",
      modelSelections: {},
    });
    await expect(resolveAiProvider({ ...context, env }, "owner")).rejects.toMatchObject({
      code: "AI_PROVIDER_UNAVAILABLE",
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(embedMany).not.toHaveBeenCalled();
  });
  it("uses Ollama by preference, with no cloud calls", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "ollama",
      modelSelections: {},
    });
    vi.mocked(embedLocalOllama).mockResolvedValue([vector]);
    vi.mocked(classifyLocalOllama).mockResolvedValue(true);
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const provider = await resolveAiProvider(context, "owner");
    expect(provider.embeddingModelKey).toBe("embeddinggemma:300m-qat-q8_0");
    expect(await provider.embed({ texts: ["synthetic"], operation: "embedding.index" })).toEqual([
      vector,
    ]);
    expect(await provider.confirmClassification(classification)).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("only sends Gateway calls to the Gateway and meters actual input/output", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "gateway",
      modelSelections: {},
    });
    vi.mocked(embedMany).mockResolvedValue({
      embeddings: [vector],
      usage: { tokens: 12 },
    } as Awaited<ReturnType<typeof embedMany>>);
    vi.mocked(generateText).mockResolvedValue({
      output: { route: "bank_accounts" },
      usage: { inputTokens: 90, outputTokens: 18 },
    } as Awaited<ReturnType<typeof generateText>>);
    const provider = await resolveAiProvider(context, "owner");
    expect(provider.embeddingModelKey).toBe("gateway/google/gemini-embedding-001@768");
    expect(
      await provider.embed({
        texts: ["synthetic"],
        operation: "embedding.index",
        module: "upload",
      }),
    ).toEqual([vector]);
    expect(await provider.confirmClassification(classification)).toBe(true);
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({
        model: expect.objectContaining({ modelId: "google/gemini-embedding-001" }),
        providerOptions: { google: { outputDimensionality: 768, taskType: "RETRIEVAL_DOCUMENT" } },
        maxRetries: 0,
      }),
    );
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: expect.objectContaining({ modelId: "alibaba/qwen-3-14b" }),
        maxRetries: 0,
      }),
    );
    expect(finishUserAiCall).toHaveBeenCalledTimes(2);
    expect(finishUserAiCall).toHaveBeenLastCalledWith(
      context.database,
      expect.objectContaining({ provider: "gateway", operation: "document.classification" }),
      expect.objectContaining({ inputTokens: 90, outputTokens: 18, outcome: "success" }),
    );
  });
  it("requires zero-retention and no-training routing for every production Gateway modality", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "gateway",
      modelSelections: {},
    });
    vi.mocked(embedMany).mockResolvedValue({
      embeddings: [vector],
      usage: { tokens: 1 },
    } as Awaited<ReturnType<typeof embedMany>>);
    vi.mocked(generateText).mockResolvedValue({
      text: "Synthetic response",
      output: { route: "bank_accounts" },
      usage: { inputTokens: 1, outputTokens: 1 },
      finishReason: "stop",
    } as Awaited<ReturnType<typeof generateText>>);
    const provider = await resolveAiProvider(
      {
        ...context,
        env: { ...context.env, NODE_ENV: "production", AI_SHARED_CLOUD_ENABLED: "true" },
      },
      "owner",
    );
    await provider.embed({ texts: ["Synthetic"], operation: "embedding.index" });
    await provider.confirmClassification(classification);
    await provider.ocr({ bytes: new Uint8Array([1]), mimeType: "image/png" });
    const privacy = { gateway: { zeroDataRetention: true, disallowPromptTraining: true } };
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({
        providerOptions: expect.objectContaining(privacy),
        maxRetries: 0,
      }),
    );
    for (const [call] of vi.mocked(generateText).mock.calls) {
      expect(call.providerOptions).toEqual(privacy);
      expect(call.maxRetries).toBe(0);
    }
  });
  it("only relaxes production routing for exact approved fixture bytes and document operations", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "gateway",
      modelSelections: {},
    });
    vi.mocked(embedMany).mockResolvedValue({
      embeddings: [vector],
      usage: { tokens: 1 },
    } as Awaited<ReturnType<typeof embedMany>>);
    vi.mocked(generateText).mockResolvedValue({
      text: "Synthetic response",
      output: { route: "bank_accounts" },
      usage: { inputTokens: 1, outputTokens: 1 },
      finishReason: "stop",
    } as Awaited<ReturnType<typeof generateText>>);
    const bytes = await readFile(
      new URL("../../../module/metadata/src/ai/rag/fixtures/image.png", import.meta.url),
    );
    const env = {
      ...context.env,
      NODE_ENV: "production",
      AI_SHARED_CLOUD_ENABLED: "true",
      AI_GATEWAY_SYNTHETIC_FIXTURES_ENABLED: "true",
    };
    const privacy = { gateway: { zeroDataRetention: true, disallowPromptTraining: true } };
    const provider = await resolveAiProvider({ ...context, env }, "owner", {
      verifiedSourceBytes: bytes,
    });
    await provider.embed({ texts: ["Synthetic"], operation: "embedding.index" });
    expect(vi.mocked(embedMany).mock.lastCall?.[0]?.providerOptions).not.toHaveProperty("gateway");
    await provider.confirmClassification(classification);
    expect(vi.mocked(generateText).mock.lastCall?.[0]?.providerOptions).toEqual({});
    await provider.ocr({ bytes, mimeType: "image/png" });
    expect(vi.mocked(generateText).mock.lastCall?.[0]?.providerOptions).toEqual({});
    await provider.embed({ texts: ["Arbitrary search"], operation: "embedding.search" });
    expect(vi.mocked(embedMany).mock.lastCall?.[0]?.providerOptions).toMatchObject(privacy);
    await provider.generate({
      system: "Respond",
      prompt: "Arbitrary prompt",
      operation: "assistant.chat",
    });
    expect(vi.mocked(generateText).mock.lastCall?.[0]?.providerOptions).toEqual(privacy);
    const modified = Uint8Array.from(bytes);
    modified[0] = (modified[0] ?? 0) ^ 1;
    for (const [settings, source] of [
      [env, modified],
      [env, undefined],
      [{ ...env, AI_GATEWAY_SYNTHETIC_FIXTURES_ENABLED: "false" }, bytes],
    ] as const) {
      const strict = await resolveAiProvider(
        { ...context, env: settings },
        "owner",
        source ? { verifiedSourceBytes: source } : undefined,
      );
      await strict.embed({ texts: ["Unknown"], operation: "embedding.index" });
      expect(vi.mocked(embedMany).mock.lastCall?.[0]?.providerOptions).toMatchObject(privacy);
      await strict.confirmClassification(classification);
      expect(vi.mocked(generateText).mock.lastCall?.[0]?.providerOptions).toEqual(privacy);
      await strict.ocr({ bytes: new Uint8Array([1]), mimeType: "image/png" });
      expect(vi.mocked(generateText).mock.lastCall?.[0]?.providerOptions).toEqual(privacy);
    }
  });
  it("uses Google-native embedding and generative APIs with the same provider selection", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "google",
      modelSelections: {},
    });
    vi.mocked(embedMany).mockResolvedValue({
      embeddings: [vector],
      usage: { tokens: NaN },
    } as Awaited<ReturnType<typeof embedMany>>);
    vi.mocked(generateText).mockResolvedValue({
      text: "Synthetic summary",
      usage: { inputTokens: 48, outputTokens: 8 },
    } as Awaited<ReturnType<typeof generateText>>);
    const provider = await resolveAiProvider(context, "owner");
    expect(provider.embeddingModelKey).toBe("google/gemini-embedding-001@768");
    expect(await provider.embed({ texts: ["synthetic"], operation: "embedding.search" })).toEqual([
      vector,
    ]);
    expect(
      await provider.generate({
        system: "Summarize only",
        prompt: "Synthetic content",
        operation: "document.summary",
      }),
    ).toBe("Synthetic summary");
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({
        model: expect.objectContaining({ modelId: "gemini-embedding-001" }),
        providerOptions: { google: { outputDimensionality: 768, taskType: "RETRIEVAL_QUERY" } },
      }),
    );
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: expect.objectContaining({ modelId: "gemini-3.5-flash-lite" }),
      }),
    );
    expect(finishUserAiCall).toHaveBeenCalledWith(
      context.database,
      expect.objectContaining({ provider: "google", operation: "embedding.search" }),
      expect.objectContaining({ inputTokens: null }),
    );
    expect(finishUserAiCall).toHaveBeenLastCalledWith(
      context.database,
      expect.objectContaining({ provider: "google", operation: "document.summary" }),
      expect.objectContaining({ inputTokens: 48, outputTokens: 8 }),
    );
  });
  it("defers a shared admission rejection without calling or metering the provider", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "gateway",
      modelSelections: {},
    });
    vi.mocked(reserveUserAiCall).mockResolvedValue({
      code: "AI_RATE_LIMITED",
      retryAfterSeconds: 120,
    });
    const provider = await resolveAiProvider(context, "owner");
    await expect(
      provider.embed({ texts: ["synthetic"], operation: "embedding.index" }),
    ).rejects.toMatchObject({ code: "AI_RATE_LIMITED", retryAfterSeconds: 120 });
    expect(embedMany).not.toHaveBeenCalled();
    expect(finishUserAiCall).not.toHaveBeenCalled();
  });
  it("records a real 429 and its Retry-After without inventing usage", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "gateway",
      modelSelections: {},
    });
    const error = new APICallError({
      message: "rate limited",
      url: "https://example.test",
      requestBodyValues: {},
      statusCode: 429,
      responseHeaders: { "retry-after": "120" },
    });
    vi.mocked(embedMany).mockRejectedValueOnce(error);
    const provider = await resolveAiProvider(context, "owner");
    await expect(
      provider.embed({ texts: ["synthetic"], operation: "embedding.index" }),
    ).rejects.toMatchObject({ code: "AI_RATE_LIMITED", retryAfterSeconds: 120 });
    expect(finishUserAiCall).toHaveBeenCalledWith(
      context.database,
      expect.objectContaining({ provider: "gateway" }),
      expect.objectContaining({
        outcome: "rate_limited",
        inputTokens: null,
        outputTokens: null,
        retryNotBefore: expect.any(Date),
      }),
    );
    expect(providerRateLimitSeconds(error)).toBe(120);
    expect(
      providerRateLimitSeconds(new GatewayRateLimitError({ statusCode: 429, cause: error })),
    ).toBe(120);
    expect(
      providerRateLimitSeconds(
        new APICallError({
          message: "unavailable",
          url: "https://example.test",
          requestBodyValues: {},
          statusCode: 503,
        }),
      ),
    ).toBeUndefined();
  });
  it("never dispatches after the account disables AI or changes provider", async () => {
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: false,
      provider: "gateway",
      modelSelections: {},
    });
    await expect(resolveAiProvider(context, "owner")).rejects.toMatchObject({
      code: "AI_DISABLED",
    });
    vi.mocked(getUserAiPreference).mockResolvedValue({
      enabled: true,
      provider: "gateway",
      modelSelections: {},
    });
    vi.mocked(reserveUserAiCall).mockResolvedValue("AI_PROVIDER_CHANGED");
    const provider = await resolveAiProvider(context, "owner");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(
      provider.embed({ texts: ["synthetic"], operation: "embedding.index" }),
    ).rejects.toMatchObject({ code: "AI_PROVIDER_CHANGED" });
    expect(fetch).not.toHaveBeenCalled();
    expect(embedMany).not.toHaveBeenCalled();
  });
});
