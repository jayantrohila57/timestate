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
PKG_NAME="@timestate/$NAME"
# Valid JS identifier for exports (kebab-case → camelCase).
SYMBOL="$(echo "$NAME" | sed -E 's/-([a-zA-Z0-9])/\U\1/g' | sed -E 's/[^a-zA-Z0-9_]//g')"
if [[ ! "$SYMBOL" =~ ^[a-zA-Z] ]]; then
  SYMBOL="pkg${SYMBOL}"
fi

if [[ -e "$PKG_DIR" ]]; then
  echo "Already exists: $PKG_DIR" >&2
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
    "@timestate/typescript-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
EOF

cat >"$PKG_DIR/tsconfig.json" <<EOF
{
  "extends": "@timestate/typescript-config/library.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
EOF

cat >"$PKG_DIR/src/index.ts" <<EOF
export const $SYMBOL = "$PKG_NAME";
EOF

cat >"$PKG_DIR/src/index.test.ts" <<EOF
import { describe, expect, it } from "vitest";
import { $SYMBOL } from "./index.js";

describe("$PKG_NAME", () => {
  it("exports package name", () => {
    expect($SYMBOL).toBe("$PKG_NAME");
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

echo "Created $PKG_DIR"
echo "Run: pnpm install && pnpm check"