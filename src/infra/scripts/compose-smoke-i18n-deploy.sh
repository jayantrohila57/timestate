#!/usr/bin/env bash
# Smoke deployed web locales + API baseline (profile web/api up).
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"

WEB_PORT="${TIMESTATE_WEB_PORT:-4000}"
API_PORT="${TIMESTATE_API_PORT:-4001}"
WEB="http://127.0.0.1:${WEB_PORT}"
API="http://127.0.0.1:${API_PORT}"
TMP="${TMPDIR:-/tmp}/timestate-smoke-$$"
mkdir -p "$TMP"
trap 'rm -rf "$TMP"' EXIT

fail() {
  echo "FAIL $*" >&2
  exit 1
}

echo "=== compose ps (web + api) ==="
compose ps timestate-web timestate-api | grep -q healthy || fail "web or api not healthy"

echo ""
echo "=== official smoke scripts ==="
"${INFRA_SCRIPTS_DIR}/compose-verify-timestate-web.sh"
"${INFRA_SCRIPTS_DIR}/compose-verify-timestate-api.sh"

echo ""
echo "=== web locale paths ==="
for path in "/" "/en-IN/" "/hi-IN/" "/ur-IN/" "/en-US/"; do
  code=$(curl -s -o "$TMP/body.html" -w "%{http_code}" "${WEB}${path}")
  grep -q "Timestate" "$TMP/body.html" || fail "missing SPA shell at ${path} (HTTP ${code})"
  echo "OK ${path} (HTTP ${code})"
done

echo ""
echo "=== web hi-IN translations in JS bundle ==="
curl -sf "${WEB}/hi-IN/" -o "$TMP/hi.html"
chunk=$(grep -oE 'assets/index-[^"]+\.js' "$TMP/hi.html" | head -1)
[ -n "$chunk" ] || fail "no entry script in hi-IN index"
curl -sf "${WEB}/${chunk}" -o "$TMP/hi-bundle.js"
grep -q "भाषा" "$TMP/hi-bundle.js" || fail "Hindi missing in ${chunk}"
echo "OK ${chunk} ships Hindi message catalog"

echo ""
echo "=== REST docs ==="
[ "$(curl -s -o /dev/null -w '%{http_code}' "${API}/api/rest/docs")" = "200" ] || fail "REST docs"
[ "$(curl -s -o /dev/null -w '%{http_code}' "${API}/api/rest/openapi.json")" = "200" ] || fail "OpenAPI JSON"
echo "OK REST docs + openapi.json"

echo ""
echo "=== REST auth/session ==="
curl -sf "${API}/api/rest/auth/session" -o "$TMP/session.json"
grep -q '"status":"success"' "$TMP/session.json" || fail "session envelope"
echo "OK anonymous session"

echo ""
echo "=== API accepts timestate-locale (health.db.ok) ==="
RPC_BODY='{"json":{"query":{},"params":{},"body":{}}}'
for loc in en-IN hi-IN; do
  curl -sf -X POST "${API}/api/rpc/health/db/ok" \
    -H "content-type: application/json" \
    -H "timestate-locale: ${loc}" \
    -d "$RPC_BODY" -o "$TMP/health.json"
  grep -q '"ok":true' "$TMP/health.json" || fail "health with locale ${loc}"
  echo "OK health/db/ok with timestate-locale=${loc}"
done

echo ""
echo "=== API localized UNAUTHORIZED (app router has no auth-gated RPC yet) ==="
echo "SKIP live probe — only health + auth.* are mounted; UNAUTHORIZED localization covered by @timestate/packages-rpc and @timestate/feature-intl unit tests"

echo ""
echo "ALL DEPLOY I18N SMOKE CHECKS PASSED"
echo "(Run repo tests: pnpm --filter @timestate/feature-intl test && pnpm --filter @timestate/timestate-web test && pnpm --filter @timestate/packages-rpc test)"