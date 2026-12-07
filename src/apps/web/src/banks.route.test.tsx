import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routeTree } from "@/routeTree.gen";

describe("banks list route", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_ORIGIN", "http://localhost:4001");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("renders banks from the API RPC client", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/api/rpc/auth/session")) {
          return new Response(
            JSON.stringify({
              json: {
                status: "success",
                message: "",
                data: { id: "user-1", roles: ["admin"] },
                error: null,
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        if (url.includes("/api/rpc/bank/list")) {
          return new Response(
            JSON.stringify({
              json: {
                status: "success",
                message: "",
                data: {
                  items: [
                    {
                      id: "00000000-0000-4000-8000-000000000099",
                      name: "Mock Bank",
                      ownerId: "user-1",
                      createdAt: "2026-01-01T00:00:00.000Z",
                    },
                  ],
                },
                error: null,
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response("not found", { status: 404 });
      }),
    );

    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/en-IN/banks"] }),
    });
    await router.load();

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Mock Bank")).toBeTruthy();
    });
  });
});
