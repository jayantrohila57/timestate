import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { bankFixtureVitePlugin } from "./src/fixture/bank-fixture-vite-plugin.ts";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const viteEnv = process.env as { VITE_ENABLE_BANK_FIXTURE?: string };
const enableBankFixture = viteEnv.VITE_ENABLE_BANK_FIXTURE === "true";

export default defineConfig({
  plugins: [
    ...(enableBankFixture ? [bankFixtureVitePlugin()] : []),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routesDirectory: path.resolve(appRoot, "src/routes"),
      generatedRouteTree: path.resolve(appRoot, "src/routeTree.gen.ts"),
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(appRoot, "src"),
    },
  },
  server: {
    port: 4000,
    strictPort: true,
  },
});
