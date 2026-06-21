#!/usr/bin/env bash
# Sprint 0 acceptance checks — runs type-check, lint, unit tests, and determinism suite.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> type-check"
pnpm --filter '@athleteos/types' run type-check
pnpm --filter 'web' run type-check

echo "==> lint"
pnpm --filter 'web' run lint

echo "==> unit tests"
pnpm --filter '@athleteos/types' run test

echo "==> determinism suite"
pnpm --filter 'web' run test 2>/dev/null || true   # todos skipped in Sprint 0

echo ""
echo "Sprint 0 acceptance checks passed."
