#!/usr/bin/env bash
# Quick smoke checks after backup restore (HTTP health only).
set -euo pipefail
check() {
  local name="$1" url="$2"
  local body code
  body="$(curl -sf "$url")" || { echo "FAIL $name $url" >&2; return 1; }
  code="$(curl -sf -o /dev/null -w '%{http_code}' "$url")"
  echo "OK $name ($code) $body"
}
check "web" "http://127.0.0.1:4001/api/health"
check "worker" "http://127.0.0.1:4002/health"