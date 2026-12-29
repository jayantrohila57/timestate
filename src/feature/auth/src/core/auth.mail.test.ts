import { describe, expect, it, vi } from "vitest";

import { createResendMagicLinkSender } from "./auth.mail.js";

describe("Resend passwordless delivery", () => {
  it("sends a server-generated link only through Resend using an idempotency hash", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id: "test-email" }), { status: 200 }));
    const send = createResendMagicLinkSender({
      apiKey: "synthetic-key",
      from: "Timestate <signin@example.invalid>",
      authOrigin: "https://timestate.in",
      fetcher,
    });
    const url =
      "https://timestate.in/api/auth/magic-link/verify?token=synthetic_test_token&callbackURL=https%3A%2F%2Ftimestate.in%2Fen-IN%2Foverview";
    await send({ email: "synthetic@example.invalid", url });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [endpoint, request] = fetcher.mock.calls[0] ?? [];
    expect(endpoint).toBe("https://api.resend.com/emails");
    const body = JSON.parse(String(request?.body));
    expect(body.to).toEqual(["synthetic@example.invalid"]);
    expect(body.text).toContain(url);
    expect(body.html).toContain("&amp;");
    expect(JSON.stringify(request?.headers)).not.toContain("synthetic_test_token");
  });
  it("rejects external or malformed links and provider failures without revealing their bodies", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("private provider details", { status: 400 }));
    const send = createResendMagicLinkSender({
      apiKey: "synthetic-key",
      from: "Timestate <signin@example.invalid>",
      authOrigin: "https://timestate.in",
      fetcher,
    });
    await expect(
      send({
        email: "synthetic@example.invalid",
        url: "https://unsafe.invalid/api/auth/magic-link/verify?token=x",
      }),
    ).rejects.toThrow("INVALID_MAGIC_LINK");
    expect(fetcher).not.toHaveBeenCalled();
    await expect(
      send({
        email: "synthetic@example.invalid",
        url: "https://timestate.in/api/auth/magic-link/verify?token=x",
      }),
    ).rejects.toThrow("EMAIL_DELIVERY_UNAVAILABLE");
  });
});
