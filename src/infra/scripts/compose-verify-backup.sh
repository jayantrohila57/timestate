#!/usr/bin/env bash
# Verify a backup archive (default: latest) without changing live data.
set -euo pipefail
# shellcheck source=compose-lib.sh
source "$(cd "$(dirname "$0")" && pwd)/compose-lib.sh"
cd "$REPO_ROOT"
BACKUP_ID="${1:-latest}"
compose --profile backup run --build --rm --no-deps timestate-backup verify "$BACKUP_ID"