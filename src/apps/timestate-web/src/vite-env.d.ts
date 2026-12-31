/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TIMESTATE_VERSION: string;
  readonly MODE: string;
  readonly VITE_API_ORIGIN?: string;
  readonly VITE_WEB_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
