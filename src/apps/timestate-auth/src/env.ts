import { parseAuthClientEnv } from "@timestate/packages-config/timestate-auth";

export const env = parseAuthClientEnv(import.meta.env);
