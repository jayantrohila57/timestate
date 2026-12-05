#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 <module|feature|infra> <name>"
  echo "Example: $0 module core"
  exit 1
}

[[ $# -eq 2 ]] || usage

KIND="$1"
NAME="$2"
case "$KIND" in
  module | feature | infra) ;;
  *) usage ;;
esac

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG_DIR="$ROOT/src/$KIND/$NAME"
UMBRELLA="$ROOT/src/$KIND/package.json"
PKG_NAME="@timestate/$KIND-$NAME"
IMPORT_PATH="@timestate/$KIND/$NAME"
# Valid JS identifier for exports (kebab-case → camelCase).
SYMBOL="$(echo "$NAME" | sed -E 's/-([a-zA-Z0-9])/\U\1/g' | sed -E 's/[^a-zA-Z0-9_]//g')"
if [[ ! "$SYMBOL" =~ ^[a-zA-Z] ]]; then
  SYMBOL="pkg${SYMBOL}"
fi

if [[ -e "$PKG_DIR" ]]; then
  echo "Already exists: $PKG_DIR" >&2
  exit 1
fi

if [[ ! -f "$UMBRELLA" ]]; then
  echo "Missing umbrella package: $UMBRELLA" >&2
  exit 1
fi

mkdir -p "$PKG_DIR/src"

cat >"$PKG_DIR/package.json" <<EOF
{
  "name": "$PKG_NAME",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./dist/index.js",
    "./package.json": "./package.json"
  },
  "scripts": {
    "build": "tsc",
    "check-types": "tsc --noEmit",
    "test": "vitest run",
    "dev": "vitest"
  },
  "devDependencies": {
    "@timestate/packages-typescript-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
EOF

cat >"$PKG_DIR/tsconfig.json" <<EOF
{
  "extends": "@timestate/packages-typescript-config/library.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
EOF

cat >"$PKG_DIR/src/index.ts" <<EOF
export const $SYMBOL = "$IMPORT_PATH";
EOF

cat >"$PKG_DIR/src/index.test.ts" <<EOF
import { describe, expect, it } from "vitest";
import { $SYMBOL } from "./index.js";

describe("$IMPORT_PATH", () => {
  it("exports import path", () => {
    expect($SYMBOL).toBe("$IMPORT_PATH");
  });
});
EOF

cat >"$PKG_DIR/vitest.config.ts" <<EOF
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
EOF

UMBRELLA="$UMBRELLA" NAME="$NAME" PKG_NAME="$PKG_NAME" node <<'NODE'
const fs = require("node:fs");
const umbrellaPath = process.env.UMBRELLA;
const name = process.env.NAME;
const pkgName = process.env.PKG_NAME;
const pkg = JSON.parse(fs.readFileSync(umbrellaPath, "utf8"));
pkg.exports = pkg.exports ?? {};
pkg.dependencies = pkg.dependencies ?? {};
const key = "./" + name;
if (pkg.exports[key]) {
  console.error("Export already registered in umbrella: " + key);
  process.exit(1);
}
pkg.exports[key] = "./" + name + "/dist/index.js";
pkg.dependencies[pkgName] = "workspace:*";
fs.writeFileSync(umbrellaPath, JSON.stringify(pkg, null, 2) + "\n");
NODE

echo "Created $PKG_DIR"
echo "Import: $IMPORT_PATH"
echo "Consumers: add \"@timestate/$KIND\": \"workspace:*\" and import \"$IMPORT_PATH\""
echo "Run: pnpm install && pnpm check"