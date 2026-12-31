import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PersonalAiPreference } from "@timestate/module-auth/client";

afterEach(cleanup);
describe("AI provider preferences", () => {
  it("selects one provider and permits setup of unconfigured cloud providers", async () => {
    const change = vi.fn();
    const select = vi.fn();
    render(
      <PersonalAiPreference
        locale="en-IN"
        state="data"
        preference={{
          enabled: true,
          development: true,
          credentials: [],
          provider: "ollama",
          availability: { ollama: true, google: false, gateway: true },
        }}
        pending={false}
        onChange={change}
        onProviderChange={select}
        onRetry={() => {}}
      />,
    );
    const picker = screen.getByRole("button", { name: /AI provider Ollama/ });
    expect(picker.textContent).toContain("Ollama");
    fireEvent.click(picker);
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Vercel AI Gateway" }));
    expect(select).toHaveBeenCalledWith("gateway");
    expect(change).not.toHaveBeenCalled();
  });
});
