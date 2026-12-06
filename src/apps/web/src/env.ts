import { parseWebClientEnv } from "@timestate/packages-config/web";

export const env = parseWebClientEnv(import.meta.env);
