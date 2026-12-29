import { createHash } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Send only application-generated, single-use links. Never log the URL, token, or provider body. */
export function createResendMagicLinkSender(options: {
  apiKey: string;
  from: string;
  authOrigin: string;
  fetcher?: typeof fetch;
}) {
  const origin = new URL(options.authOrigin).origin;
  const send = options.fetcher ?? fetch;
  return async ({ email, url }: { email: string; url: string }) => {
    const link = new URL(url);
    if (
      link.origin !== origin ||
      link.pathname !== "/api/auth/magic-link/verify" ||
      !link.searchParams.has("token")
    )
      throw new Error("INVALID_MAGIC_LINK");
    const escaped = link.href
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      headers: {
        authorization: `Bearer ${options.apiKey}`,
        "content-type": "application/json",
        "idempotency-key": `timestate-magic-${createHash("sha256").update(link.href).digest("hex")}`,
      },
      body: JSON.stringify({
        from: options.from,
        to: [email],
        subject: "Sign in to Timestate",
        text: `Open this secure sign-in link within 10 minutes: ${link.href}\n\nThis link can only be used once. If you did not request it, ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:24px auto"><h1>Sign in to Timestate</h1><p>Use your secure, single-use link to continue. It expires in 10 minutes.</p><p><a href="${escaped}">Continue to Timestate</a></p><p>If you did not request this email, ignore it.</p></div>`,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("EMAIL_DELIVERY_UNAVAILABLE");
  };
}

/** Explicit development-only mailbox for one authorized local test recipient; never email or expose via HTTP. */
export function createLocalMagicLinkSender(options: {
  recipient: string;
  directory: string;
  authOrigin: string;
}) {
  const origin = new URL(options.authOrigin);
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
    process.env["NODE_ENV"] === "production"
  )
    throw new Error("LOCAL_MAILBOX_REQUIRED");
  return async ({ email, url }: { email: string; url: string }) => {
    if (
      email.toLowerCase() !== options.recipient.toLowerCase() ||
      new URL(url).origin !== origin.origin
    )
      throw new Error("EMAIL_DELIVERY_UNAVAILABLE");
    await mkdir(options.directory, { recursive: true, mode: 0o700 });
    const target = join(options.directory, "latest.json");
    const temporary = join(options.directory, `message-${crypto.randomUUID()}.tmp`);
    await writeFile(
      temporary,
      JSON.stringify({ email, url, createdAt: new Date().toISOString() }),
      { mode: 0o600, flag: "wx" },
    );
    await rename(temporary, target);
  };
}
