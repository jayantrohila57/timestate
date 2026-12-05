import type { z } from "zod";
import type { ollamaBaseUrlSchema } from "./ollama.env.js";

export type OllamaClient = {
  baseUrl: string;
};

export type CreateOllamaClientOptions = {
  baseUrl: string;
};

export type OllamaBaseUrl = z.infer<typeof ollamaBaseUrlSchema>;

export type OllamaTagsResponse = {
  models: Array<{ name: string }>;
};
