import type { SessionUser } from "@/lib/auth-api";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createAppRouter } from "@/router";

vi.mock("@/lib/auth-api", () => ({
  fetchAuthSession: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}));

import { fetchAuthSession } from "@/lib/auth-api";

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createAppRouter({ queryClient });
  const history = createMemoryHistory({ initialEntries: [path] });
  router.update({ history });

  return {
    queryClient,
    router,
    view: render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}

describe("protected account route", () => {
  it("redirects anonymous users to sign-in", async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue(null);
    const { router } = renderAt("/en-IN/account");

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/en-IN/sign-in");
    });
  });

  it("renders the protected Account shell without page content when session exists", async () => {
    const session: SessionUser = { id: "user-1", roles: ["user"] };
    vi.mocked(fetchAuthSession).mockResolvedValue(session);
    renderAt("/en-IN/account");

    expect(await screen.findByRole("tab", { name: "Account" })).toBeTruthy();
    expect(screen.queryByText(/user-1/)).toBeNull();
  });
});
