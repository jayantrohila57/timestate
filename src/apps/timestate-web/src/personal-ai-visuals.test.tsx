// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PersonalAiPreference, PersonalAiUsage } from "@timestate/module-auth/client";

afterEach(cleanup);

describe("AI settings and usage", () => {
  it("keeps provider and model selection accessible, with distinct credential management", async () => {
    const onProviderChange = vi.fn();
    const onModelChange = vi.fn();
    const onCredentialChange = vi.fn().mockResolvedValue(undefined);
    const options = {
      documentProcessing: ["test/model-a", "test/model-b"],
      summarization: ["test/model-b"],
      embedding: ["test/embed"],
      chat: ["test/model-b"],
      vision: ["test/vision"],
    };
    render(
      <PersonalAiPreference
        locale="en-IN"
        state="data"
        preference={{
          enabled: true,
          provider: "gateway",
          development: false,
          availability: { ollama: false, gateway: true, google: false },
          selectedModels: {
            documentProcessing: "test/model-a",
            summarization: "test/model-b",
            embedding: "test/embed",
            chat: "test/model-b",
            vision: "test/vision",
          },
          modelOptions: options,
          credentials: [
            { provider: "gateway", configured: true, developmentFallback: false, updatedAt: null },
          ],
        }}
        pending={false}
        onChange={vi.fn()}
        onProviderChange={onProviderChange}
        onModelChange={onModelChange}
        onCredentialChange={onCredentialChange}
        onRetry={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^AI provider / }));
    expect(screen.queryByRole("menuitemradio", { name: "Ollama (development only)" })).toBeNull();
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Google Gemini" }));
    expect(onProviderChange).toHaveBeenCalledWith("google");
    fireEvent.click(screen.getByRole("button", { name: /^Document processing / }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "test/model-b" }));
    expect(onModelChange).toHaveBeenCalledWith("documentProcessing", "test/model-b");
    const key = screen.getByPlaceholderText("Key saved") as HTMLInputElement;
    expect(key.type).toBe("password");
    expect(key.value).toBe("");
    expect(screen.getByRole("button", { name: "Replace key" })).toHaveProperty("disabled", true);
  });
  it("renders recorded provider and model totals, reserved allowance and collapsed exact details", () => {
    const usage = {
      period: "all_time" as const,
      allowanceTokens: 1000,
      chargedTokens: 200,
      remainingTokens: 750,
      reservedTokens: 50,
      unknownTokenCalls: 1,
      knownTokenCalls: 2,
      calls: 3,
      successful: 2,
      failed: 0,
      pending: 1,
      inputTokens: 180,
      outputTokens: 20,
      embeddingTokens: null,
      elapsedMs: 500,
      byModule: [
        {
          module: "upload",
          calls: 3,
          chargedTokens: 200,
          reservedTokens: 50,
          inputTokens: 180,
          outputTokens: 20,
        },
      ],
      byModelPurpose: [
        {
          provider: "gateway",
          model: "test/model",
          operation: "document_processing",
          module: "upload",
          calls: 3,
          inputTokens: 180,
          outputTokens: 20,
          embeddingTokens: null,
          chargedTokens: 200,
          reservedTokens: 50,
          successful: 2,
          failed: 0,
          pending: 1,
        },
      ],
      byModel: [
        { provider: "gateway", model: "test/model", calls: 3, inputTokens: 180, outputTokens: 20 },
      ],
      byOperation: [
        {
          operation: "document_processing" as const,
          calls: 3,
          inputTokens: 180,
          outputTokens: 20,
          chargedTokens: 200,
          reservedTokens: 50,
        },
      ],
    };
    const { container } = render(<PersonalAiUsage locale="en-IN" usage={usage} />);
    const meter = screen.getByRole("meter", { name: "Token allowance" }) as HTMLMeterElement;
    expect(meter.value).toBe(250);
    expect(meter.max).toBe(1000);
    expect(screen.getByText("Usage by provider")).toBeTruthy();
    expect(screen.getAllByText("Vercel AI Gateway").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText("This ledger records tokens and requests, not provider billing charges."),
    ).toBeTruthy();
    const details = container.querySelectorAll("details");
    expect(details).toHaveLength(2);
    expect([...details].every((item) => !item.open)).toBe(true);
    expect(details[1]?.textContent).toContain("test/model");
    expect(details[1]?.textContent).toContain("180");
    expect(details[1]?.textContent).toContain("50");
  });
});
