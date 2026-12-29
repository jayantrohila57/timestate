import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PersonalAiPreference } from "@timestate/module-auth/client";

afterEach(cleanup);
describe("AI provider preferences", () => {
  it("selects one provider and permits setup of unconfigured cloud providers", () => {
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
    const picker = screen.getByRole("combobox");
    expect((picker as HTMLSelectElement).value).toBe("ollama");
    fireEvent.change(picker, { target: { value: "gateway" } });
    expect(select).toHaveBeenCalledWith("gateway");
    expect(change).not.toHaveBeenCalled();
  });
});
