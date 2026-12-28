import path from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { startupShellPlugin } from "../../feature/shell-kit/src/startup-html.ts";

const appRoot = path.dirname(fileURLToPath(import.meta.url));

const { VITE_GATEWAY_ORIGIN: gateway } = process.env;
if (
  gateway &&
  gateway !== "http://timestate.localhost" &&
  gateway !== "https://timestate.localhost"
)
  throw new Error("Invalid Timestate gateway origin");
const gatewayHost = gateway ? new URL(gateway).hostname : undefined;

export default defineConfig({
  base: gateway ? "/" : "/",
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
    ...(gatewayHost ? { host: "127.0.0.1", allowedHosts: [gatewayHost] } : {}),
  },
});
