/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly MODE: string;
  readonly VITE_API_ORIGIN?: string;
  readonly VITE_ENABLE_BANK_FIXTURE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
