import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { MutationFeedbackProvider } from "@timestate/feature-query-kit";
import { initializeShellTheme } from "@timestate/feature-shell-kit";

import { wirePublicMonitoring } from "@/lib/public-monitoring";
import { createAppRouter } from "@/router";
import "@/styles/globals.css";

initializeShellTheme();

const queryClient = new QueryClient();
const router = createAppRouter({ queryClient });
wirePublicMonitoring(router);

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element #root not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <MutationFeedbackProvider>
        <RouterProvider router={router} />
      </MutationFeedbackProvider>
    </QueryClientProvider>
  </StrictMode>,
);
