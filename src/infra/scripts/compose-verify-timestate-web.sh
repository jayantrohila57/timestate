#!/usr/bin/env bash
# Smoke the timestate-web static shell (Compose profile web).
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"

PORT="${TIMESTATE_WEB_PORT:-4000}"
URL="http://127.0.0.1:${PORT}/"

if ! curl -sf "$URL" | grep -q "Timestate"; then
  echo "FAIL timestate-web home on :${PORT}" >&2
  exit 1
fi

echo "OK timestate-web home (${PORT})"