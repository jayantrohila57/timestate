import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const html = readFileSync("src/apps/timestate-web/dist/index.html", "utf8");
const config = JSON.parse(readFileSync("vercel.json", "utf8"));
const policy = config.services.web.headers
  .flatMap(({ headers }) => headers)
  .find(({ key }) => key === "Content-Security-Policy")?.value;
if (!policy) throw new Error("Missing Web Content Security Policy");
const hashes = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gu)]
  .map(([, script]) => script)
  .filter((script) => script.trim())
  .map((script) => "'sha256-" + createHash("sha256").update(script).digest("base64") + "'");
const configured = [...policy.matchAll(/'sha256-[^']+'/gu)].map(([hash]) => hash);
if (
  hashes.length === 0 ||
  hashes.length !== configured.length ||
  hashes.some((hash) => !configured.includes(hash))
) {
  throw new Error(
    "Built startup scripts no longer match the CSP. Review and update the exact script hashes.",
  );
}
console.log("Web CSP: all " + hashes.length + " inline script hashes verified");
