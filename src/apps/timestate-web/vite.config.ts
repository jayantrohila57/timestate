import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { startupShellPlugin } from "../../feature/shell-kit/src/startup-html.ts";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const { version: productVersion } = JSON.parse(
  readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
) as { version: string };

export default defineConfig({
  base: "/",
  define: {
    "import.meta.env.VITE_TIMESTATE_VERSION": JSON.stringify(productVersion),
    "import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG": JSON.stringify(
      process.env["VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG"] ??
        process.env["VERCEL_OBSERVABILITY_CLIENT_CONFIG"] ??
        "",
    ),
  },
  plugins: [
    startupShellPlugin("web"),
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
    dedupe: ["react", "react-dom", "zustand"],
    alias: {
      "@": path.resolve(appRoot, "src"),
    },
  },
  optimizeDeps: {
    include: ["zustand", "zustand/react/shallow", "zustand/middleware", "zustand/vanilla"],
  },
  server: {
    port: 4000,
    strictPort: true,
    host: "127.0.0.1",
    proxy: {
      "/api/rpc": { target: "http://127.0.0.1:4001", changeOrigin: false },
      "/api/rest": { target: "http://127.0.0.1:4001", changeOrigin: false },
      "/api/auth": { target: "http://127.0.0.1:4001", changeOrigin: false },
    },
  },
});
