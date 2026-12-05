#!/usr/bin/env bash
# One-shot backup of Compose Postgres + MinIO into src/infra/data/backups/.
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"
cd "$REPO_ROOT"
compose --profile backup run --build --rm timestate-backup once