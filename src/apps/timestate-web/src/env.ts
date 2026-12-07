import { parseWebClientEnv } from "@timestate/packages-config/timestate-web";

export const env = parseWebClientEnv(import.meta.env);
