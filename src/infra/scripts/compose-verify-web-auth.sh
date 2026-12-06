#!/usr/bin/env bash
# Smoke Better Auth + session surfaces through Docker-published web (timestate-web on :4001).
set -euo pipefail

BASE_URL="${WEB_BASE_URL:-http://127.0.0.1:4001}"
ORIGIN="${WEB_ORIGIN:-http://localhost:4001}"
TEST_EMAIL="${AUTH_TEST_EMAIL:-docker-test@timestate.local}"
TEST_PASSWORD="${AUTH_TEST_PASSWORD:-timestate-docker-test-01}"
TEST_NAME="${AUTH_TEST_NAME:-Docker Test}"
COOKIE_FILE="${AUTH_COOKIE_FILE:-/tmp/timestate-auth-cookies.txt}"

RPC_BODY='{"json":{"query":{},"params":{},"body":{}}}'

rpc_whoami_authenticated() {
  python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["json"]["data"]["authenticated"])' 2>/dev/null
}

session_is_null() {
  local body="$1"
  [[ "$body" == "null" || "$body" == "" ]]
}

echo "==> health"
curl -sf "${BASE_URL}/api/health" | grep -qx ok

rm -f "$COOKIE_FILE"

echo "==> get-session (anonymous)"
anon_session="$(curl -sS "${BASE_URL}/api/auth/get-session")"
if ! session_is_null "$anon_session"; then
  echo "FAIL expected anonymous get-session to be null, got: $anon_session" >&2
  exit 1
fi

echo "==> rpc health.session.whoami (anonymous)"
whoami_anon="$(
  curl -sS -X POST "${BASE_URL}/api/rpc/health/session/whoami" \
    -H 'content-type: application/json' \
    -d "$RPC_BODY"
)"
if [[ "$(printf '%s' "$whoami_anon" | rpc_whoami_authenticated)" != "False" ]]; then
  echo "FAIL anonymous whoami: $whoami_anon" >&2
  exit 1
fi

echo "==> sign-up (idempotent if user already exists)"
sign_up_body="$(mktemp)"
sign_up_code="$(
  curl -sS -o "$sign_up_body" -w '%{http_code}' -X POST "${BASE_URL}/api/auth/sign-up/email" \
    -H 'content-type: application/json' \
    -d "$(printf '{"name":"%s","email":"%s","password":"%s"}' "$TEST_NAME" "$TEST_EMAIL" "$TEST_PASSWORD")"
)"
if [[ "$sign_up_code" != "200" && "$sign_up_code" != "422" ]]; then
  echo "FAIL sign-up HTTP $sign_up_code" >&2
  cat "$sign_up_body" >&2
  exit 1
fi
rm -f "$sign_up_body"

echo "==> sign-in"
sign_in_body="$(mktemp)"
sign_in_code="$(
  curl -sS -o "$sign_in_body" -w '%{http_code}' -X POST "${BASE_URL}/api/auth/sign-in/email" \
    -H 'content-type: application/json' \
    -c "$COOKIE_FILE" \
    -d "$(printf '{"email":"%s","password":"%s"}' "$TEST_EMAIL" "$TEST_PASSWORD")"
)"
if [[ "$sign_in_code" != "200" ]]; then
  echo "FAIL sign-in HTTP $sign_in_code" >&2
  cat "$sign_in_body" >&2
  exit 1
fi
rm -f "$sign_in_body"

echo "==> get-session (authenticated)"
session_body="$(curl -sS "${BASE_URL}/api/auth/get-session" -b "$COOKIE_FILE")"
if ! printf '%s' "$session_body" | grep -q "$TEST_EMAIL"; then
  echo "FAIL get-session missing email: $session_body" >&2
  exit 1
fi

echo "==> home RSC reflects session"
home_html="$(curl -sS "${BASE_URL}/en-IN" -b "$COOKIE_FILE")"
if ! printf '%s' "$home_html" | grep -q "$TEST_EMAIL"; then
  echo "FAIL home page missing signed-in email" >&2
  exit 1
fi
if ! printf '%s' "$home_html" | grep -q 'Sign out'; then
  echo "FAIL home page missing Sign out control" >&2
  exit 1
fi

echo "==> rpc health.session.whoami (authenticated)"
whoami_auth="$(
  curl -sS -X POST "${BASE_URL}/api/rpc/health/session/whoami" \
    -H 'content-type: application/json' \
    -b "$COOKIE_FILE" \
    -d "$RPC_BODY"
)"
if [[ "$(printf '%s' "$whoami_auth" | rpc_whoami_authenticated)" != "True" ]]; then
  echo "FAIL authenticated whoami: $whoami_auth" >&2
  exit 1
fi

echo "==> sign-out"
sign_out_code="$(
  curl -sS -o /dev/null -w '%{http_code}' -X POST "${BASE_URL}/api/auth/sign-out" \
    -H 'content-type: application/json' \
    -H "Origin: ${ORIGIN}" \
    -b "$COOKIE_FILE" \
    -c "$COOKIE_FILE" \
    -d '{}'
)"
if [[ "$sign_out_code" != "200" ]]; then
  echo "FAIL sign-out HTTP $sign_out_code" >&2
  exit 1
fi

echo "==> get-session (after sign-out)"
post_session="$(curl -sS "${BASE_URL}/api/auth/get-session" -b "$COOKIE_FILE")"
if ! session_is_null "$post_session"; then
  echo "FAIL get-session still set after sign-out: $post_session" >&2
  exit 1
fi

echo "==> home shows sign-in links after sign-out"
home_signed_out="$(curl -sS "${BASE_URL}/en-IN" -b "$COOKIE_FILE")"
if ! printf '%s' "$home_signed_out" | grep -q 'Sign in'; then
  echo "FAIL home missing sign-in link after sign-out" >&2
  exit 1
fi

echo "OK web auth + session via ${BASE_URL} (${TEST_EMAIL})"