#!/usr/bin/env bash
# ============================================================================
# AthleteOS — Local Development Bootstrap
# ============================================================================
# Run once after cloning the repository.
# Prerequisites: Node.js >=20, pnpm >=9, Supabase CLI >=1.200, Docker
# ============================================================================

set -euo pipefail

CYAN='\033[0;36m'
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

log()   { echo -e "${CYAN}[setup]${NC} $1"; }
ok()    { echo -e "${GREEN}[ok]${NC} $1"; }
error() { echo -e "${RED}[error]${NC} $1" >&2; exit 1; }

# ── Prerequisites check ───────────────────────────────────────────────────────

log "Checking prerequisites..."

command -v node >/dev/null 2>&1 || error "Node.js not found. Install >=20 from https://nodejs.org"
NODE_VERSION=$(node -v | cut -d. -f1 | tr -d 'v')
[ "$NODE_VERSION" -ge 20 ] || error "Node.js >=20 required. Found: $(node -v)"

command -v pnpm >/dev/null 2>&1 || error "pnpm not found. Install: npm install -g pnpm"
command -v supabase >/dev/null 2>&1 || error "Supabase CLI not found. Install: https://supabase.com/docs/guides/cli"
command -v docker >/dev/null 2>&1 || error "Docker not found. Install: https://docker.com"

ok "All prerequisites found."

# ── Install dependencies ──────────────────────────────────────────────────────

log "Installing dependencies..."
pnpm install
ok "Dependencies installed."

# ── Environment file ──────────────────────────────────────────────────────────

if [ ! -f .env.local ]; then
  log "Creating .env.local from .env.example..."
  cp .env.example .env.local
  echo ""
  echo "  ⚠️  Edit .env.local and fill in your Supabase project values."
  echo "  Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY"
  echo ""
else
  ok ".env.local already exists."
fi

if [ ! -f supabase/.env ]; then
  log "Creating supabase/.env..."
  cat > supabase/.env << 'EOF'
# Supabase CLI environment — fill in your project values
SUPABASE_PROJECT_ID=
SUPABASE_DB_PASSWORD=
EOF
  echo "  ⚠️  Edit supabase/.env with your SUPABASE_PROJECT_ID and SUPABASE_DB_PASSWORD."
else
  ok "supabase/.env already exists."
fi

# ── Start Supabase local instance ─────────────────────────────────────────────

log "Starting Supabase local instance..."
supabase start
ok "Supabase local instance running."

# ── Apply migrations ──────────────────────────────────────────────────────────

log "Applying migrations..."
supabase db reset
ok "Migrations applied."

# ── Seed rules ───────────────────────────────────────────────────────────────

log "Seeding rule definitions..."
PGPASSWORD=postgres psql \
  postgresql://postgres:postgres@127.0.0.1:54322/postgres \
  -f supabase/seed-rules.sql
ok "Rules seeded."

# ── Build packages ────────────────────────────────────────────────────────────

log "Building shared packages..."
pnpm turbo build --filter='./packages/*'
ok "Packages built."

# ── Run acceptance checks ────────────────────────────────────────────────────

log "Running schema acceptance checks..."
PGPASSWORD=postgres psql \
  postgresql://postgres:postgres@127.0.0.1:54322/postgres \
  -f scripts/acceptance-checks.sql \
  --no-psqlrc \
  -v ON_ERROR_STOP=1
ok "Acceptance checks passed."

# ── Run unit tests ────────────────────────────────────────────────────────────

log "Running unit tests..."
pnpm turbo test
ok "All tests passed."

# ── Summary ───────────────────────────────────────────────────────────────────

echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║         AthleteOS dev environment ready        ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════╝${NC}"
echo ""
echo "  Supabase Studio:  http://localhost:54323"
echo "  Database:         postgresql://postgres:postgres@localhost:54322/postgres"
echo "  Next.js dev:      pnpm --filter @athleteos/web dev"
echo ""
echo "  Next steps:"
echo "    1. Confirm Sprint 0 exit gate (see SPRINT_0_CHECKLIST.md)"
echo "    2. Spike Strava OAuth: supabase functions serve strava-callback"
echo "    3. Test Health Connect on Víctor's device"
echo ""
