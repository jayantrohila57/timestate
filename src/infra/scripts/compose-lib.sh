# shellcheck shell=bash
# Shared paths for infra Compose shell scripts (sourced, not executed).
INFRA_SCRIPTS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${INFRA_SCRIPTS_DIR}/../../.." && pwd)"
COMPOSE_FILE="${REPO_ROOT}/src/infra/compose/docker-compose.yml"
COMPOSE_PROJECT_DIR="${REPO_ROOT}/src/infra/compose"
INFRA_DATA_DIR="${REPO_ROOT}/src/infra/data"
BACKUP_ARCHIVE_DIR="${INFRA_DATA_DIR}/backups"

compose() {
  docker compose -f "$COMPOSE_FILE" --project-directory "$COMPOSE_PROJECT_DIR" "$@"
}