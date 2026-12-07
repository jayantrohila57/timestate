#!/usr/bin/env bash
# Restructure src/feature/*/src into role folders (core, api, schema, types, adapters, probe).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FEATURE_ROOT="$ROOT/src/feature"

restructure_actions() {
  local d="$FEATURE_ROOT/actions/src"
  mkdir -p "$d/core" "$d/api" "$d/schema"
  for f in actions.registry.ts actions.registry.test.ts actions.constants.ts actions.types.ts actions.utils.ts; do
    mv "$d/$f" "$d/core/"
  done
  for f in actions.mcp.ts actions.mcp.test.ts; do
    mv "$d/$f" "$d/api/"
  done
  mv "$d/actions.mcp.schema.ts" "$d/api/"
  mv "$d/actions.schema.ts" "$d/schema/"
}

restructure_api_host() {
  local d="$FEATURE_ROOT/api-host/src"
  mkdir -p "$d/api" "$d/core" "$d/types"
  mv "$d/api-host.rpc-context.ts" "$d/api/"
  mv "$d/api-host.runtime.ts" "$d/core/"
  mv "$d/api-host.exports.test.ts" "$d/core/"
  mv "$d/api-host.types.ts" "$d/types/"
}

restructure_audit() {
  local d="$FEATURE_ROOT/audit/src"
  mkdir -p "$d/adapters" "$d/core" "$d/schema" "$d/types"
  mv "$d/audit.drizzle.ts" "$d/adapters/"
  mv "$d/audit.memory.ts" "$d/adapters/"
  mv "$d/audit.recorder.ts" "$d/audit.recorder.test.ts" "$d/core/"
  mv "$d/audit.schema.ts" "$d/schema/"
  mv "$d/audit.types.ts" "$d/types/"
}

restructure_auth() {
  local d="$FEATURE_ROOT/auth/src"
  mkdir -p "$d/api" "$d/core" "$d/schema" "$d/types"
  mv "$d/auth.rpc.ts" "$d/api/"
  for f in auth.server.ts auth.session.ts auth.session.test.ts auth.roles.ts auth.roles.test.ts auth.node.ts; do
    mv "$d/$f" "$d/core/"
  done
  for f in auth.env.ts auth.env.test.ts auth.constants.ts; do
    mv "$d/$f" "$d/schema/"
  done
  mv "$d/auth.types.ts" "$d/types/"
}

restructure_events() {
  local d="$FEATURE_ROOT/events/src"
  mkdir -p "$d/core" "$d/schema" "$d/types"
  for f in events.bus.ts events.registry.ts events.registry.test.ts events.errors.ts events.constants.ts events.utils.ts; do
    mv "$d/$f" "$d/core/"
  done
  mv "$d/events.schema.ts" "$d/schema/"
  mv "$d/events.types.ts" "$d/types/"
}

restructure_intl() {
  local d="$FEATURE_ROOT/intl/src"
  mkdir -p "$d/core" "$d/api" "$d/schema" "$d/types"
  for f in intl.formats.ts intl.locales.ts intl.localize.ts intl.localize.test.ts \
    intl.messages.ts intl.messages.test.ts intl.preferences.ts intl.preferences.test.ts \
    intl.profile.ts intl.profile.test.ts intl.request.ts intl.use-intl.ts; do
    mv "$d/$f" "$d/core/"
  done
  mv "$d/intl.headers.ts" "$d/intl.headers.test.ts" "$d/api/"
  mv "$d/intl.schema.ts" "$d/schema/"
  mv "$d/intl.types.ts" "$d/types/"
  mv "$d/messages" "$d/core/messages"
}

restructure_object_storage() {
  local d="$FEATURE_ROOT/object-storage/src"
  mkdir -p "$d/core" "$d/types"
  mv "$d/object-storage.client.ts" "$d/object-storage.client.test.ts" "$d/core/"
  mv "$d/object-storage.types.ts" "$d/types/"
}

restructure_permissions() {
  local d="$FEATURE_ROOT/permissions/src"
  mkdir -p "$d/core" "$d/schema" "$d/types"
  for f in permissions.policy.ts permissions.policy.test.ts permissions.errors.ts \
    permissions.constants.ts permissions.response.ts; do
    mv "$d/$f" "$d/core/"
  done
  mv "$d/permissions.schema.ts" "$d/schema/"
  mv "$d/permissions.types.ts" "$d/types/"
}

restructure_queue_jobs() {
  local d="$FEATURE_ROOT/queue-jobs/src"
  mkdir -p "$d/probe"
  for f in queue-jobs.probe.handler.ts queue-jobs.probe.handler.test.ts \
    queue-jobs.probe.integration.test.ts queue-jobs.probe.producer.ts \
    queue-jobs.probe.repository.ts queue-jobs.probe.schema.ts queue-jobs.probe.worker.ts; do
    mv "$d/$f" "$d/probe/"
  done
}

restructure_realtime() {
  local d="$FEATURE_ROOT/realtime/src"
  mkdir -p "$d/core" "$d/types"
  mv "$d/realtime.bridge.ts" "$d/realtime.bridge.test.ts" "$d/realtime.hub.ts" "$d/core/"
  mv "$d/realtime.types.ts" "$d/types/"
}

restructure_actions
restructure_api_host
restructure_audit
restructure_auth
restructure_events
restructure_intl
restructure_object_storage
restructure_permissions
restructure_queue_jobs
restructure_realtime

echo "Feature folder moves complete."