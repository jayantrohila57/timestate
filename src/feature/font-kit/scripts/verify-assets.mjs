import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const base = new URL("../", import.meta.url);
const manifest = readFileSync(new URL("SHA256SUMS", base), "utf8").trim().split("\n");
for (const line of manifest) {
  const [expected, file] = line.split("  ");
  const actual = createHash("sha256")
    .update(readFileSync(new URL(file, base)))
    .digest("hex");
  if (actual !== expected) throw new Error(`Font Kit checksum mismatch: ${file}`);
}
console.log(`Verified ${manifest.length} font assets and license records.`);
