import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { consoleLoginUrl, consoleSignedOutUrl } from "@/lib/console-auth-redirect";
import { ConsoleIntlProvider } from "@/lib/console-intl-provider";
import { createAppRouter } from "@/router";

describe("console routes", () => {
  it("renders the forbidden screen and uses centralized Auth", async () => {
    const queryClient = new QueryClient();
    const router = createAppRouter({ queryClient });
    router.update({
      history: createMemoryHistory({ initialEntries: ["/forbidden"] }),
    });
    await router.load();

    render(
      <QueryClientProvider client={queryClient}>
        <ConsoleIntlProvider>
          <RouterProvider router={router} />
        </ConsoleIntlProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole("heading", { name: "Access denied" })).toBeTruthy();
    expect(new URL(consoleLoginUrl("/management/users/test")).pathname).toBe("/en-IN/sign-in");
    expect(new URL(consoleLoginUrl("/management/users/test")).searchParams.get("returnTo")).toBe(
      "http://localhost:4007/management/users/test",
    );
    expect(new URL(consoleLoginUrl("//untrusted.invalid")).searchParams.get("returnTo")).toBe(
      "http://localhost:4007/dashboard",
    );
    expect(new URL(consoleSignedOutUrl()).searchParams.has("returnTo")).toBe(false);
  });
});
