#!/usr/bin/env bash
# Smoke RPC health on timestate-api (Compose profile api).
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"

PORT="${TIMESTATE_API_PORT:-4001}"
URL="http://127.0.0.1:${PORT}/api/rpc/health/db/ok"
BODY='{"json":{"query":{},"params":{},"body":{}}}'

if ! curl -sf -X POST "$URL" -H "content-type: application/json" -d "$BODY" | grep -q '"ok":true'; then
  echo "FAIL timestate-api health.db.ok on :${PORT}" >&2
  exit 1
fi

echo "OK timestate-api health.db.ok (${PORT})"