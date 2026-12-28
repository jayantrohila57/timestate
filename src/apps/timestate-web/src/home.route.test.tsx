import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createAppRouter } from "@/router";

describe("home route", () => {
  it("renders the app title", async () => {
    const queryClient = new QueryClient();
    const router = createAppRouter({ queryClient });
    router.update({
      history: createMemoryHistory({ initialEntries: ["/en-IN"] }),
    });
    await router.load();

    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("heading", { name: "Timestate" })).toBeTruthy();
  });
});
