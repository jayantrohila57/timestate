import type { AiModelPurpose, AiModelSelections, AiProviderKey } from "@timestate/packages-db";

/** Defaults are verified in provider catalogs. Change intentionally and reindex a new model space. */
export const aiModels = {
  ollama: {
    text: "qwen3:0.6b",
    embedding: "embeddinggemma:300m-qat-q8_0",
    modelKey: "embeddinggemma:300m-qat-q8_0",
  },
  google: {
    text: "gemini-3.5-flash-lite",
    embedding: "gemini-embedding-001",
    modelKey: "google/gemini-embedding-001@768",
  },
  gateway: {
    text: "alibaba/qwen-3-14b",
    embedding: "google/gemini-embedding-001",
    modelKey: "gateway/google/gemini-embedding-001@768",
  },
} satisfies Record<AiProviderKey, { text: string; embedding: string; modelKey: string }>;

const googleText = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"];
const gatewayText = ["alibaba/qwen-3-14b", "alibaba/qwen-3-30b", "mistral/mistral-large-3"];
const localText = ["qwen3:0.6b"];
export const modelOptions: Record<AiProviderKey, Record<AiModelPurpose, string[]>> = {
  ollama: {
    documentProcessing: localText,
    summarization: localText,
    chat: localText,
    embedding: [aiModels.ollama.embedding],
    vision: [],
  },
  google: {
    documentProcessing: googleText,
    summarization: googleText,
    chat: googleText,
    embedding: [aiModels.google.embedding],
    vision: googleText,
  },
  gateway: {
    documentProcessing: gatewayText,
    summarization: gatewayText,
    chat: gatewayText,
    embedding: [aiModels.gateway.embedding],
    vision: ["mistral/mistral-large-3", "alibaba/qwen3.6-35b-a3b"],
  },
} satisfies Record<AiProviderKey, Record<AiModelPurpose, string[]>>;
export function resolveAiModels(provider: AiProviderKey, selections: AiModelSelections = {}) {
  const options = modelOptions[provider];
  const get = (purpose: AiModelPurpose) => {
    const saved = selections[provider]?.[purpose];
    return saved && options[purpose].includes(saved) ? saved : (options[purpose][0] ?? "");
  };
  const embedding = get("embedding");
  return {
    documentProcessing: get("documentProcessing"),
    summarization: get("summarization"),
    chat: get("chat"),
    vision: get("vision"),
    embedding,
    modelKey:
      embedding === aiModels[provider].embedding
        ? aiModels[provider].modelKey
        : `${provider}/${embedding}@768`,
  };
}
