# AI architecture and usage

The server-only `packages/ai-provider` module is the reusable inference entry point for Timestate. Users select Ollama (development only), Google Gemini, or Vercel AI Gateway. Cloud requests use the Vercel AI SDK; Ollama uses its local API. There is no automatic provider fallback or historical-document upload when a provider changes.

## Account settings

- **AI & Usage → AI Settings**: enable or disable AI, select one provider, and choose allowed models per document processing, summarization, embedding/search, chat and OCR/vision. Models are validated server-side. The local development provider has no vision model configured. A provider change does not mix incompatible vector spaces.
- **Provider API keys**: HTTPS production requests save user-owned Gemini or Gateway keys through `PUT /api/rest/auth/ai-credential`. Keys are write-only, encrypted with AES-256-GCM using the server's `AI_CREDENTIAL_ENCRYPTION_KEY` (32 random bytes encoded as base64), scoped to owner and provider, and excluded from responses, audit details, client-query cache and logs. Removing a saved key does not revoke it at the provider. Development can use ignored local environment keys; production cannot use those shared development fallbacks. Keep the encryption key in protected server configuration and preserve it across deployments.
- **Usage**: actual provider/model/module/purpose counts and input, output and embedding token totals from SDK/provider responses. Unreported counts remain unknown, never zero. The uploader shows compact contextual usage on processing and summary views. `GET /api/rest/auth/ai-usage` returns the owner-scoped ledger summary. Legacy unattributed calls remain `legacy`.

Default allowance is 2,000,000 cumulative tokens per owner, not a monthly provider budget. Every inference reserves a bounded ceiling atomically under the owner lock and settles actual reported counts; failed or unknown calls conservatively keep their reservation. The ledger stores call IDs, provider, model, module, purpose, workflow/item correlation, outcome and safe counters, never document content or credentials. It does not infer cost or report provider account credits.

## Document workflow

Digital PDF text, CSV records, TXT lines and XLSX worksheets use bounded deterministic extraction. Scanned and mixed PDF pages are rendered locally; only unreadable pages are sent to the selected vision-capable provider. JPEG, PNG and WebP can use the same OCR path. OCR text is an unverified transcription, not verified financial facts. Legacy XLS, TIFF, BMP, GIF, encrypted workbooks and unavailable vision providers are explicitly blocked instead of silently claiming successful extraction. Password-protected PDFs retain their existing unlock workflow.

The selected embedding model indexes source-referenced chunks at 768 dimensions. Semantic search compares vectors only within their model identity; lexical search supports other indexed model spaces until the user explicitly reindexes. After extraction, the closed document catalog proposes a candidate from source evidence and the selected model confirms or abstains. Ambiguous or unavailable classification preserves review/uncategorized behavior. Models cannot invent folders or overwrite user choices. Summarization and chat have shared generation adapters/model choices; domain-specific workflows are not automatic yet.

Verified locally with synthetic digital PDFs, XLSX, scanned PDF and PNG. Gateway Mistral Large 3 completed OCR and classification, Gemini Embedding 001 returned 768-dimensional embeddings, and Ollama Qwen/EmbeddingGemma handled local imports. Direct Gemini requires an account key and live validation. No production deployment or migration was performed.
