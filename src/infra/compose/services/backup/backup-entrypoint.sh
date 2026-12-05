#!/usr/bin/env bash
set -euo pipefail

POSTGRES_HOST="${POSTGRES_HOST:-timestate-postgres}"
POSTGRES_USER="${POSTGRES_USER:-timestate}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-localdev}"
POSTGRES_DB="${POSTGRES_DB:-timestate}"
MINIO_ENDPOINT="${MINIO_ENDPOINT:-http://timestate-minio:9000}"
MINIO_ROOT_USER="${MINIO_ROOT_USER:-timestate}"
MINIO_ROOT_PASSWORD="${MINIO_ROOT_PASSWORD:-localdev}"
S3_BUCKET="${S3_BUCKET:-timestate}"
BACKUP_ROOT="${BACKUP_ROOT:-/backups}"
BACKUP_INTERVAL_SECONDS="${BACKUP_INTERVAL_SECONDS:-86400}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"

resolve_backup_dir() {
  local id="${1:-latest}"
  local dir
  if [[ "$id" == "latest" ]]; then
    if [[ ! -f "${BACKUP_ROOT}/latest.txt" ]]; then
      echo "no latest.txt under ${BACKUP_ROOT}" >&2
      exit 1
    fi
    id="$(tr -d '\r\n' <"${BACKUP_ROOT}/latest.txt")"
  fi
  dir="${BACKUP_ROOT}/${id}"
  if [[ ! -d "$dir" ]]; then
    echo "backup not found: ${dir}" >&2
    exit 1
  fi
  if [[ ! -f "${dir}/postgres.dump" ]]; then
    echo "missing ${dir}/postgres.dump" >&2
    exit 1
  fi
  printf '%s' "$dir"
}

run_backup() {
  local ts dir
  ts="$(date -u +%Y-%m-%dT%H%M%SZ)"
  dir="${BACKUP_ROOT}/${ts}"
  mkdir -p "$dir"

  export PGPASSWORD="$POSTGRES_PASSWORD"
  pg_dump -h "$POSTGRES_HOST" -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f "${dir}/postgres.dump"

  mc alias set timestate "$MINIO_ENDPOINT" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null
  mc mirror --overwrite "timestate/${S3_BUCKET}" "${dir}/minio"

  printf '%s\n' "$ts" >"${BACKUP_ROOT}/latest.txt"
  echo "backup written to ${dir}"
}

prune_old_backups() {
  find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime +"${BACKUP_RETENTION_DAYS}" -exec rm -rf {} +
}

verify_backup() {
  local dir
  dir="$(resolve_backup_dir "${1:-latest}")"
  echo "verifying ${dir}"

  pg_restore --list "${dir}/postgres.dump" >/dev/null
  echo "  postgres.dump: archive list ok"

  if [[ ! -d "${dir}/minio" ]]; then
    echo "  minio/: missing (optional if bucket was empty)" >&2
  else
    local count
    count="$(find "${dir}/minio" -type f 2>/dev/null | wc -l | tr -d ' ')"
    echo "  minio/: present (${count} file(s))"
  fi

  echo "verify ok: ${dir}"
}

restore_backup() {
  local dir
  dir="$(resolve_backup_dir "${1:-latest}")"

  if [[ "${RESTORE_CONFIRM:-}" != "yes" ]]; then
    echo "refusing restore without RESTORE_CONFIRM=yes (destructive)" >&2
    exit 1
  fi

  echo "restoring from ${dir} into ${POSTGRES_DB} @ ${POSTGRES_HOST} and bucket ${S3_BUCKET}"

  export PGPASSWORD="$POSTGRES_PASSWORD"
  pg_restore -h "$POSTGRES_HOST" -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --role="$POSTGRES_USER" \
    "${dir}/postgres.dump"

  mc alias set timestate "$MINIO_ENDPOINT" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null
  if [[ -d "${dir}/minio" ]]; then
    mc mirror --overwrite "${dir}/minio" "timestate/${S3_BUCKET}"
  else
    echo "  minio/: skipped (no directory in backup)"
  fi

  echo "restore ok: ${dir}"
}

mode="${1:-loop}"
case "$mode" in
  once)
    run_backup
    prune_old_backups
    ;;
  loop)
    while true; do
      run_backup
      prune_old_backups
      sleep "$BACKUP_INTERVAL_SECONDS"
    done
    ;;
  verify)
    verify_backup "${2:-latest}"
    ;;
  restore)
    restore_backup "${2:-latest}"
    ;;
  *)
    echo "usage: timestate-backup {once|loop|verify [id]|restore [id]}" >&2
    exit 1
    ;;
esac