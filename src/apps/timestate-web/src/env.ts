import { parseWebClientEnv } from "@timestate/packages-config/timestate-web";

// The deployed SPA and backend share a domain. A missing build-time origin must
// never send a preview or production request to a different deployment.
const sameOrigin = typeof window === "undefined" ? undefined : window.location.origin;
export const env = parseWebClientEnv({
  ...import.meta.env,
  ...(import.meta.env.PROD && sameOrigin
    ? { VITE_API_ORIGIN: sameOrigin, VITE_WEB_ORIGIN: sameOrigin }
    : {}),
});
