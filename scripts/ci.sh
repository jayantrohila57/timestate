#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> pnpm install (frozen lockfile)"
pnpm install --frozen-lockfile

echo "==> pnpm check"
pnpm check

echo "==> pnpm test"
pnpm test

echo "==> pnpm build"
pnpm build

echo "==> CI passed"