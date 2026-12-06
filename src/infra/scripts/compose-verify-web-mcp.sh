#!/usr/bin/env bash
# Smoke MCP on Docker web (:4001) — expects session_whoami in tools/list.
set -euo pipefail

BASE_URL="${WEB_BASE_URL:-http://127.0.0.1:4001}"
MCP_URL="${BASE_URL}/api/mcp"

echo "==> mcp initialize"
init_body="$(mktemp)"
init_code="$(
  curl -sS -o "$init_body" -w '%{http_code}' -X POST "$MCP_URL" \
    -H 'content-type: application/json' \
    -H 'accept: application/json, text/event-stream' \
    -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"compose-verify","version":"1.0.0"}}}'
)"
if [[ "$init_code" != "200" ]]; then
  echo "FAIL initialize HTTP $init_code" >&2
  cat "$init_body" >&2
  exit 1
fi
if ! grep -q '"name":"timestate"' "$init_body"; then
  echo "FAIL initialize body missing timestate server" >&2
  cat "$init_body" >&2
  exit 1
fi
rm -f "$init_body"

curl -sS -o /dev/null -X POST "$MCP_URL" \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","method":"notifications/initialized"}' || true

echo "==> tools/list contains session_whoami"
list_body="$(mktemp)"
list_code="$(
  curl -sS -o "$list_body" -w '%{http_code}' -X POST "$MCP_URL" \
    -H 'content-type: application/json' \
    -H 'accept: application/json, text/event-stream' \
    -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
)"
if [[ "$list_code" != "200" ]]; then
  echo "FAIL tools/list HTTP $list_code" >&2
  cat "$list_body" >&2
  exit 1
fi
if ! grep -q 'session_whoami' "$list_body"; then
  echo "FAIL tools/list missing session_whoami" >&2
  cat "$list_body" >&2
  exit 1
fi
rm -f "$list_body"

echo "OK web MCP via ${MCP_URL}"