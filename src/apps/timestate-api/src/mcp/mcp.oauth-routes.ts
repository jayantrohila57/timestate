import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { TimestateApiRuntime } from "@/runtime/runtime.types.js";

import { z } from "zod";

import {
  mcpResource,
  mcpScopes,
  oauthProviderAuthServerMetadata,
  verifyOAuthQueryParams,
} from "@timestate/feature/auth";
import {
  fastifyRequestToWebRequest,
  isTrustedLocalMcpRequest,
  sendWebResponseToFastify,
} from "@timestate/packages/mcp";

import { createTimestateRpcContext } from "@/rpc/rpc.context.js";

const escapeHtml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const clientInput = z.strictObject({
  name: z.string().min(1).max(80),
  redirectUri: z.url().refine((value) => {
    const u = new URL(value);
    return (
      u.protocol === "http:" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) &&
      !!u.port &&
      !u.username &&
      !u.password &&
      !u.hash
    );
  }, "Use a native loopback redirect URI"),
});
/** Called only after signed OAuth query validation. Permit the registered native callback
 * origin in form-action because Chromium checks form redirect destinations too. */
export function localCallbackOrigin(value: string | null): string | undefined {
  const parsed = clientInput.shape.redirectUri.safeParse(value);
  return parsed.success ? new URL(parsed.data).origin : undefined;
}
function page(
  reply: FastifyReply,
  title: string,
  body: string,
  status = 200,
  callbackOrigins: readonly string[] = [],
) {
  return (
    reply
      .code(status)
      .header(
        "content-security-policy",
        `default-src 'none'; form-action 'self'${callbackOrigins.map((origin) => ` ${origin}`).join("")}; frame-ancestors 'none'; base-uri 'none'`,
      )
      // Chromium emits Origin: null for same-origin form POSTs under no-referrer.
      // same-origin preserves the strict origin gate while still suppressing external referrers.
      .header("referrer-policy", "same-origin")
      .header("cache-control", "no-store")
      .type("text/html; charset=utf-8")
      .send(
        `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><main><h1>${escapeHtml(title)}</h1>${body}</main></html>`,
      )
  );
}
export function registerMcpOAuthRoutes(server: FastifyInstance, runtime: TimestateApiRuntime) {
  const apiOrigin = new URL(runtime.env.BETTER_AUTH_URL).origin;
  const resource = mcpResource(runtime.env.BETTER_AUTH_URL);
  // Never make the local authorization server reachable from a non-loopback hostname.
  if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(apiOrigin).hostname)) return;
  server.register(async (instance) => {
    instance.addContentTypeParser(
      "application/x-www-form-urlencoded",
      { parseAs: "string" },
      (_req, body, done) => done(null, body),
    );
    const local = (req: FastifyRequest, reply: FastifyReply, mutation = false) => {
      if (!isTrustedLocalMcpRequest(req) || (mutation && req.headers.origin !== apiOrigin)) {
        reply.code(403).send({
          error: "forbidden",
          message: "This authorization endpoint allows only trusted local requests.",
        });
        return false;
      }
      return true;
    };
    const forward = async (req: FastifyRequest, reply: FastifyReply) => {
      if (!local(req, reply)) return;
      await sendWebResponseToFastify(
        reply,
        await runtime.auth.handler(fastifyRequestToWebRequest(req)),
      );
    };
    for (const path of [
      "/.well-known/oauth-protected-resource",
      "/.well-known/oauth-protected-resource/api/mcp",
      "/api/auth/.well-known/oauth-authorization-server",
      "/.well-known/oauth-authorization-server/api/auth",
      "/api/auth/jwks",
      "/api/auth/oauth2/authorize",
    ])
      instance.get(path, async (req, reply) => {
        if (!local(req, reply)) return;
        if (path === "/.well-known/oauth-authorization-server/api/auth") {
          await sendWebResponseToFastify(
            reply,
            await oauthProviderAuthServerMetadata(runtime.auth)(fastifyRequestToWebRequest(req)),
          );
          return;
        }
        await forward(req, reply);
      });
    for (const path of [
      "/api/auth/oauth2/token",
      "/api/auth/oauth2/revoke",
      "/api/auth/oauth2/introspect",
    ])
      instance.post(path, forward);
    // Explicit admin-only registration; no public DCR or arbitrary web redirect URIs.
    instance.post("/mcp-auth/clients", async (req, reply) => {
      if (!local(req, reply, true)) return;
      const actor = await createTimestateRpcContext(runtime, req);
      if (!actor.user?.roles.includes("admin"))
        return reply
          .code(403)
          .send({ error: "forbidden", message: "Administrator access is required." });
      const parsed = clientInput.safeParse(req.body);
      if (!parsed.success)
        return reply.code(400).send({
          error: "invalid_request",
          message: "Provide a client name and native loopback redirect URI.",
        });
      const client = await runtime.auth.api.adminCreateOAuthClient({
        headers: fastifyRequestToWebRequest(req).headers,
        body: {
          client_name: parsed.data.name,
          redirect_uris: [parsed.data.redirectUri],
          resources: [resource],
          scope: mcpScopes.join(" "),
          token_endpoint_auth_method: "none",
          application_type: "native",
          grant_types: ["authorization_code"],
          response_types: ["code"],
          require_pkce: true,
          skip_consent: false,
        },
      });
      return reply.code(201).header("cache-control", "no-store").send({
        client_id: client.client_id,
        redirect_uris: client.redirect_uris,
        scope: client.scope,
      });
    });
    for (const screen of ["login", "consent"] as const) {
      const path = `/mcp-auth/${screen}`;
      instance.get(path, async (req, reply) => {
        if (!local(req, reply)) return;
        const signed = new URL(req.url, apiOrigin).search.slice(1);
        if (!(await verifyOAuthQueryParams(signed, runtime.env.BETTER_AUTH_SECRET)))
          return page(
            reply,
            "Invalid authorization request",
            "<p>Restart authorization in your MCP client.</p>",
            400,
          );
        const params = new URLSearchParams(signed);
        const scope = (params.get("scope") ?? "").split(" ");
        const hidden = `<input type="hidden" name="oauth_query" value="${escapeHtml(signed)}">`;
        if (screen === "login")
          return page(
            reply,
            "Sign in to Timestate",
            runtime.env.NODE_ENV === "test"
              ? `<p>Continue to the requested local MCP client.</p><form method="post" action="${path}">${hidden}<p><label>Email <input name="email" type="email" autocomplete="email" required></label></p><p><label>Password <input name="password" type="password" autocomplete="current-password" required></label></p><button type="submit">Sign in</button></form>`
              : `<p>Continue to the requested local MCP client with your configured provider.</p><form method="post" action="${path}">${hidden}${runtime.env.GOOGLE_CLIENT_ID && runtime.env.GOOGLE_CLIENT_SECRET ? '<button name="provider" value="google" type="submit">Continue with Google</button>' : ""} ${runtime.env.GITHUB_CLIENT_ID && runtime.env.GITHUB_CLIENT_SECRET ? '<button name="provider" value="github" type="submit">Continue with GitHub</button>' : ""}</form><p>If no provider is available, sign in to the local Timestate web application and restart authorization.</p>`,
            200,
            [
              ...(runtime.env.GOOGLE_CLIENT_ID && runtime.env.GOOGLE_CLIENT_SECRET
                ? ["https://accounts.google.com"]
                : []),
              ...(runtime.env.GITHUB_CLIENT_ID && runtime.env.GITHUB_CLIENT_SECRET
                ? ["https://github.com"]
                : []),
            ],
          );
        const explanations: Record<string, string> = {
          "mcp:read": "Read records allowed by your account role.",
          "mcp:write": "Create, update or delete your permitted records.",
          "mcp:admin": "Access administrative actions only if your account is an administrator.",
        };
        return page(
          reply,
          "Authorize local MCP client",
          `<p>Client ID: ${escapeHtml(params.get("client_id") ?? "")}</p><ul>${scope.map((s) => `<li>${escapeHtml(s)}: ${escapeHtml(explanations[s] ?? s)}</li>`).join("")}</ul><p>This access expires in five minutes, and revoking your session stops access.</p><form method="post" action="${path}">${hidden}<button name="accept" value="true" type="submit">Approve</button> <button name="accept" value="false" type="submit">Deny</button></form>`,
          200,
          [localCallbackOrigin(params.get("redirect_uri"))].filter((origin): origin is string =>
            Boolean(origin),
          ),
        );
      });
      instance.post(path, async (req, reply) => {
        if (!local(req, reply, true)) return;
        const form = new URLSearchParams(typeof req.body === "string" ? req.body : "");
        const signed = form.get("oauth_query") ?? "";
        if (!(await verifyOAuthQueryParams(signed, runtime.env.BETTER_AUTH_SECRET)))
          return page(
            reply,
            "Invalid authorization request",
            "<p>Restart authorization in your MCP client.</p>",
            400,
          );
        const provider = form.get("provider");
        if (
          screen === "login" &&
          runtime.env.NODE_ENV !== "test" &&
          provider !== "google" &&
          provider !== "github"
        )
          return page(
            reply,
            "Sign-in unavailable",
            "<p>Select a configured provider and try again.</p>",
            400,
          );
        const passwordTest = runtime.env.NODE_ENV === "test" && screen === "login" && !provider;
        const endpoint =
          screen === "login"
            ? passwordTest
              ? "/api/auth/sign-in/email"
              : "/api/auth/sign-in/social"
            : "/api/auth/oauth2/consent";
        const body =
          screen === "login"
            ? passwordTest
              ? { email: form.get("email"), password: form.get("password"), oauth_query: signed }
              : {
                  provider,
                  oauth_query: signed,
                  callbackURL: new URL("/en-IN/overview", runtime.env.TIMESTATE_WEB_ORIGIN).href,
                }
            : { accept: form.get("accept") === "true", oauth_query: signed };
        const headers = fastifyRequestToWebRequest(req).headers;
        headers.set("content-type", "application/json");
        headers.delete("content-length");
        const result = await runtime.auth.handler(
          new Request(new URL(endpoint, apiOrigin), {
            method: "POST",
            headers,
            body: JSON.stringify(body),
          }),
        );
        const recordConsent = async (location: string | null) => {
          if (screen !== "consent" || form.get("accept") !== "true" || !location) return;
          try {
            const redirect = new URL(location, apiOrigin);
            const approved = new URLSearchParams(signed).get("redirect_uri");
            if (!approved) return;
            const original = new URL(approved);
            if (
              redirect.origin !== original.origin ||
              redirect.pathname !== original.pathname ||
              !redirect.searchParams.has("code") ||
              redirect.searchParams.has("error")
            )
              return;
            const actor = await createTimestateRpcContext(runtime, req);
            if (actor.user)
              await runtime.auditRecorder.record({
                actionId: "authorize.deviceauthorization",
                actorId: actor.user.id,
                targetType: "auth",
                metadata: { outcome: "success" },
              });
          } catch {
            runtime.logger.warn("MCP consent activity unavailable");
          }
        };
        if (result.status >= 300 && result.status < 400) {
          await recordConsent(result.headers.get("location"));
          await sendWebResponseToFastify(reply, result);
          return;
        }
        const payload = await result.json().catch(() => null);
        if (result.ok && payload && typeof payload.url === "string" && payload.redirect === true) {
          await recordConsent(payload.url);
          const responseHeaders = new Headers({
            location: payload.url,
            "cache-control": "no-store",
          });
          for (const cookie of result.headers.getSetCookie())
            responseHeaders.append("set-cookie", cookie);
          await sendWebResponseToFastify(
            reply,
            new Response(null, { status: 303, headers: responseHeaders }),
          );
          return;
        }
        return page(
          reply,
          "Authorization could not continue",
          "<p>Check your credentials or restart authorization in your MCP client.</p>",
          result.ok ? 400 : result.status,
        );
      });
    }
  });
}
