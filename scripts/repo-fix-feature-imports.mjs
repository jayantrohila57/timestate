#!/usr/bin/env node
/** Rewrite relative ./ imports in feature src trees after role-folder moves. */
import fs from "node:fs";
import path from "node:path";

const featureRoot = path.resolve("src/feature");

function buildMap(srcDir) {
  /** @type {Map<string, string>} */
  const map = new Map();
  for (const file of walkTs(srcDir)) {
    const rel = path.relative(srcDir, file).replace(/\.ts$/, ".js").replaceAll("\\", "/");
    const key = path.basename(file, ".ts");
    map.set(key, rel);
  }
  return map;
}

function* walkTs(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      yield* walkTs(full);
    } else if (ent.name.endsWith(".ts")) {
      yield full;
    }
  }
}

function rewriteFile(file, srcDir, fileMap) {
  const dir = path.dirname(file);
  const text = fs.readFileSync(file, "utf8");
  const next = text.replace(/from "(\.\/[^"]+\.js)"/g, (match, spec) => {
    const base = path.basename(spec, ".js");
    const target = fileMap.get(base);
    if (target === undefined) {
      return match;
    }
    const absTarget = path.join(srcDir, target);
    let rel = path.relative(dir, absTarget).replaceAll("\\", "/");
    if (!rel.startsWith(".")) {
      rel = `./${rel}`;
    }
    return `from "${rel}"`;
  });
  if (next !== text) {
    fs.writeFileSync(file, next);
  }
}

for (const ent of fs.readdirSync(featureRoot, { withFileTypes: true })) {
  if (!ent.isDirectory()) continue;
  const srcDir = path.join(featureRoot, ent.name, "src");
  if (!fs.existsSync(srcDir)) continue;
  const fileMap = buildMap(srcDir);
  for (const file of walkTs(srcDir)) {
    rewriteFile(file, srcDir, fileMap);
  }
  console.log(`fixed imports: ${ent.name}`);
}
