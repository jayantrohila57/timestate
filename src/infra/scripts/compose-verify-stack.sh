#!/usr/bin/env bash
# Quick smoke checks after backup restore (shared infra only; no app containers yet).
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"
cd "$REPO_ROOT"

compose exec -T timestate-postgres pg_isready -U timestate -d timestate >/dev/null
echo "OK postgres pg_isready"

if curl -sf -o /dev/null "http://127.0.0.1:4004/minio/health/live"; then
  echo "OK minio health (4004)"
else
  echo "FAIL minio http://127.0.0.1:4004/minio/health/live" >&2
  exit 1
fi