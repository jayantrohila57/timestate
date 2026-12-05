#!/usr/bin/env bash
# Disaster recovery: restore Postgres + MinIO from a backup (default: latest).
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"
cd "$REPO_ROOT"

usage() {
  echo "usage: $0 [--yes] [backup-id|latest]" >&2
  exit 1
}

CONFIRM=""
BACKUP_ID="latest"
for arg in "$@"; do
  case "$arg" in
    --yes) CONFIRM=yes ;;
    latest | *-*-*T*) BACKUP_ID="$arg" ;;
    -h | --help) usage ;;
    *) echo "unknown argument: $arg" >&2; usage ;;
  esac
done

if [[ "$CONFIRM" != "yes" ]]; then
  echo "This overwrites the live Postgres database and MinIO bucket contents." >&2
  echo "Stop writers first: compose stop timestate-web timestate-worker" >&2
  read -r -p "Type yes to restore from ${BACKUP_ID}: " answer
  if [[ "$answer" != "yes" ]]; then
    echo "aborted" >&2
    exit 1
  fi
fi

compose stop timestate-web timestate-worker 2>/dev/null || true
compose up -d timestate-postgres timestate-minio
compose exec -T timestate-postgres pg_isready -U timestate -d timestate

RESTORE_CONFIRM=yes compose --profile backup run --build --rm timestate-backup restore "$BACKUP_ID"

compose up -d timestate-web timestate-worker
echo "restore finished; run src/infra/scripts/compose-verify-stack.sh and compose-verify-backup.sh latest"