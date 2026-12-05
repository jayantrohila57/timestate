import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";

/** CLI-only stub for `@better-auth/cli generate` (no live DB). */
export const auth = betterAuth({
  emailAndPassword: { enabled: true },
  plugins: [admin()],
  database: drizzleAdapter(
    // @ts-expect-error — generate does not connect
    {},
    { provider: "pg" },
  ),
});
