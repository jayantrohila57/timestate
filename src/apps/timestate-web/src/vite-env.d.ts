/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly MODE: string;
  readonly VITE_GATEWAY_ORIGIN?: string;
  readonly VITE_API_ORIGIN?: string;
  readonly VITE_AUTH_ORIGIN?: string;
  readonly VITE_WEB_ORIGIN?: string;
  readonly VITE_CONSOLE_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
