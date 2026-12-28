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
  base: gateway ? "/console/" : "/",
  plugins: [
    startupShellPlugin("console"),
    {
      name: "timestate-gateway-direct-compatibility",
      configureServer(server) {
        if (!gateway) return;
        server.middlewares.use((request, response, next) => {
          const host = request.headers.host;
          const path = request.url ?? "/";
          const pathname = path.split("?", 1)[0] ?? "/";
          const directHost = host === "localhost:4007" || host === "127.0.0.1:4007";
          const localRoute =
            path === "/" ||
            /^\/(?:dashboard|management|system|users|roles|sessions|audits|health|stats|sign-in|forbidden)(?:\/|\?|$)/.test(
              path,
            );
          if (
            directHost &&
            localRoute &&
            !pathname.includes("\\") &&
            !/%2f|%5c/i.test(pathname) &&
            (request.method === "GET" || request.method === "HEAD")
          ) {
            response.statusCode = 307;
            response.setHeader("Location", `${gateway}/console${path}`);
            response.end();
            return;
          }
          next();
        });
      },
    },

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
    port: 4007,
    strictPort: true,
    ...(gatewayHost ? { host: "127.0.0.1", allowedHosts: [gatewayHost] } : {}),
  },
});
