import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { MutationFeedbackProvider } from "@timestate/feature-query-kit";
import { initializeShellTheme } from "@timestate/feature-shell-kit";

import { ConsoleIntlProvider } from "@/lib/console-intl-provider";
import { createAppRouter } from "@/router";
import "@/styles/globals.css";

initializeShellTheme();

const queryClient = new QueryClient();
const router = createAppRouter({ queryClient });

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element #root not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <MutationFeedbackProvider>
        <ConsoleIntlProvider>
          <RouterProvider router={router} />
        </ConsoleIntlProvider>
      </MutationFeedbackProvider>
    </QueryClientProvider>
  </StrictMode>,
);
