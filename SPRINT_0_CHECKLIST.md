# Sprint 0 Verification Checklist

## Exit gate: Schema migrates cleanly on staging; one user authenticates; Health Connect go/no-go documented; Strava OAuth manually verified.

---

### 0.1 — Monorepo initialised

- [ ] `pnpm install` succeeds with no errors
- [ ] `pnpm turbo build --filter='./packages/*'` succeeds
- [ ] TypeScript strict mode: `pnpm turbo type-check` exits 0
- [ ] Unit tests: `pnpm turbo test` exits 0
- [ ] D-suite skeleton: `pnpm test:determinism` exits 0 (all `.todo` tests skipped, none fail)

### 0.2 — Supabase local (dev)

- [ ] `supabase start` starts without errors
- [ ] `supabase db reset` applies all 6 migrations without errors
- [ ] `psql ... -f scripts/acceptance-checks.sql` returns 0 rows for all 10 checks
- [ ] `psql ... -f supabase/seed-rules.sql` inserts 6 rule_definition rows

### 0.3 — Supabase staging

- [ ] `supabase db push --project-ref <staging-id>` applies all 6 migrations
- [ ] Acceptance checks pass on staging database
- [ ] `supabase gen types typescript --project-id <staging-id>` generates valid TypeScript
- [ ] Generated types committed to `packages/types/src/database.ts`

### 0.4 — Authentication

- [ ] Magic link email received when signing in at `/sign-in`
- [ ] Callback at `/api/auth/callback` exchanges code for session
- [ ] Session cookie set; middleware redirects to `/onboarding` (no profile yet)
- [ ] `user_profile` row created by `handle_new_user` trigger
- [ ] Sign-out clears session cookie and redirects to `/sign-in`

### 0.5 — Next.js scaffold

- [ ] `pnpm --filter @athleteos/web dev` starts on port 3000
- [ ] `/sign-in` page renders without errors
- [ ] `/today` route loads after sign-in (shows placeholder text)
- [ ] Bottom navigation renders on `/today`, `/coach`, `/reviews`
- [ ] Dark mode: `<html data-theme="dark">` applies correct CSS variables
- [ ] Reduced motion: animation CSS respects `prefers-reduced-motion`

### 0.6 — Packages

- [ ] `packages/formula`: all golden calculations pass
  - `epley(60, 8) === 76`
  - `roundDisplay(54.25) === 54.3`
- [ ] `packages/confidence`: all confidence factor tests pass
- [ ] `packages/types`: Zod schemas validate correctly (SeasonWeights sum check)

### 0.7 — Strava OAuth spike (manual)

- [ ] Created Strava developer app at https://developers.strava.com
- [ ] `client_id` and `client_secret` obtained
- [ ] Authorization URL generated with PKCE code_verifier
- [ ] OAuth flow completes; access_token received
- [ ] Webhook subscription created; challenge echo verified
- [ ] **Decision recorded:** Strava scope = `activity:read` / `activity:read_all` (circle one)

### 0.8 — Health Connect device spike (manual, Víctor's device)

Complete table and record go/no-go:

| Check | Result (pass / fail / N/A) |
|---|---|
| Xiaomi Mi Fitness writes `SleepSessionRecord` to Health Connect | |
| REM/deep/light stages available | |
| Resting HR available | |
| Timestamps and timezone stable | |
| Background read permission persists after reboot | |

**Decision:**
- [ ] **Go** — Implement Health Connect integration in Sprint 1
- [ ] **No-go** — Use Plan B (manual sleep) as primary path; Health Connect deferred

### 0.9 — CI pipeline

- [ ] `ci.yml` passes on feature branch push
- [ ] type-check, lint, unit-tests, build jobs all green
- [ ] D1–D13 todo tests do not cause CI to fail (todos are skipped)

### 0.10 — Environment configuration

- [ ] `.env.local` created (not committed) with real Supabase values
- [ ] `supabase/.env` created (not committed) with project ID + DB password
- [ ] `.env.example` committed with all keys documented and no real values
- [ ] Vault secrets set on staging:
  - [ ] `anthropic_api_key`
  - [ ] `strava_client_id`
  - [ ] `strava_client_secret`
  - [ ] `strava_webhook_verify_token`
  - [ ] `worker_invocation_secret`
  - [ ] `anthropic_model`

---

## Sprint 0 sign-off

When all items above are checked:

- **Date completed:** ___________
- **Schema version on staging:** 6 migrations applied ✓
- **Strava scope decision:** ___________
- **Health Connect decision:** Go / No-go ___________
- **Ready for Sprint 1:** Yes / No

---

## Sprint 0 → Sprint 1 hand-off

Sprint 1 begins when:
1. All checklist items above are checked.
2. One private user has authenticated on staging.
3. `packages/formula` and `packages/confidence` unit tests are all green in CI.
4. Health Connect decision is documented.

**Do not begin Sprint 1 implementation until all four conditions are met.**
