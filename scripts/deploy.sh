#!/usr/bin/env bash
# Deploy to staging or production.
# Usage: ./scripts/deploy.sh [staging|production]
set -euo pipefail

TARGET="${1:-staging}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

case "$TARGET" in
  staging)
    echo "==> Deploying to staging"
    supabase db push --project-ref "$STAGING_SUPABASE_PROJECT_ID"
    supabase functions deploy --project-ref "$STAGING_SUPABASE_PROJECT_ID"
    vercel deploy --token "$VERCEL_TOKEN"
    ;;
  production)
    echo "==> Deploying to production"
    supabase db push --project-ref "$SUPABASE_PROJECT_ID"
    supabase functions deploy --project-ref "$SUPABASE_PROJECT_ID"
    vercel deploy --prod --token "$VERCEL_TOKEN"
    ;;
  *)
    echo "Usage: $0 [staging|production]" >&2
    exit 1
    ;;
esac

echo "Deploy to $TARGET complete."
