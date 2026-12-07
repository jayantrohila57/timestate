import { parseConsoleClientEnv } from "@timestate/packages-config/timestate-console";

export const env = parseConsoleClientEnv(import.meta.env);
