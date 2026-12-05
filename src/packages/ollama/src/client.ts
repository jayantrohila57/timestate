export type OllamaClient = {
  baseUrl: string;
};

export type CreateOllamaClientOptions = {
  baseUrl: string;
};

export function createOllamaClient(options: CreateOllamaClientOptions): OllamaClient {
  const baseUrl = options.baseUrl.replace(/\/$/, "");
  return { baseUrl };
}
