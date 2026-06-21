# AthleteOS — STEP 5 Build Specification

**Version:** 1.0  
**Status:** Final build specification — ready for implementation  
**Owner:** Víctor Guerra  
**Date:** 2026-06-21  
**Sources of truth:** STEP 1 TDD + DDL, STEP 2 Functional Spec, STEP 3 UX Spec, STEP 4 Architecture  
**MVP scope:** Option A — Morning Brief, AI Coach, Weekly Review + logging + Settings + thin detail routes  
**Calculation version:** `athleteos-fs-1.0`

---

## 0. Governing Constraints

These constraints are non-negotiable throughout implementation:

1. **No frontend code** until the complete Supabase schema and all six migrations are verified on staging.
2. **No service-role key** ever reaches a browser bundle.
3. **No Claude call** inside a database transaction.
4. **No IRI score** is displayed unless `publish_numeric = true`.
5. **No nutrition target** is modified without `nutritionist_authorized: true` metadata.
6. **Every deterministic test** (D1–D13 from STEP 4 §9) must pass before Sprint 3 is closed.
7. **Health veto (R6)** is implemented and tested before any R1–R5 rule is active.

---

## 1. Repository Structure

### 1.1 Monorepo layout

```
athleteos/
├── apps/
│   └── web/                        # Next.js application
├── packages/
│   ├── scoring/                    # IRI, Decision Engine, Priority Engine (pure TS, no DB deps)
│   ├── confidence/                 # Confidence model computations
│   ├── formula/                    # clamp, lerp, piecewise, safe_div, Epley
│   └── types/                      # Shared TypeScript types and Zod schemas
├── supabase/
│   ├── migrations/                 # Numbered SQL migration files
│   ├── functions/                  # Edge Functions (one directory per function)
│   ├── seed-rules.sql              # R1–R6 rule_definition seed
│   ├── seed-cron.sql               # pg_cron job definitions
│   └── config.toml                 # Supabase CLI config
├── tests/
│   ├── determinism/                # D1–D13 acceptance suite
│   ├── scoring/                    # Unit tests for packages/scoring
│   └── integration/                # Edge Function integration tests (Deno)
├── scripts/
│   ├── setup-dev.sh                # Local environment bootstrap
│   ├── run-acceptance.sh           # Staging acceptance gate
│   └── deploy.sh                   # Production deployment sequence
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── staging-deploy.yml
│       └── prod-deploy.yml
├── .env.example                    # Documented variable list (no real values)
├── turbo.json                      # Turborepo pipeline config
└── package.json                    # Workspace root
```

### 1.2 Toolchain

| Tool | Purpose | Version constraint |
|---|---|---|
| Node.js | Runtime for Next.js and build tooling | ≥20 LTS |
| pnpm | Package manager (workspaces) | ≥9 |
| Turborepo | Monorepo build pipeline and caching | ≥2 |
| TypeScript | Language | ≥5.4 strict mode |
| Deno | Edge Function runtime | Supabase-managed (2.x) |
| Supabase CLI | Local dev, migrations, function deployment | ≥1.200 |
| Vitest | Unit and integration testing | ≥2 |
| Playwright | End-to-end testing | ≥1.44 |
| ESLint + Prettier | Linting and formatting | project-configured |

---

## 2. Next.js Application Structure

### 2.1 Framework choices

- **Next.js 15** with App Router.
- **React 19** (concurrent features for streaming Morning Brief).
- **`@supabase/ssr`** for server-side session handling; never `@supabase/auth-helpers` (deprecated).
- **Tailwind CSS 4** for styling (JIT; no config file required).
- **Radix UI primitives** (unstyled, accessible) for overlays, dialogs, selects.
- **Recharts** for trend charts (accessible, respects reduced-motion).
- **Zod** for runtime validation of API responses and form inputs.
- **React Hook Form** for all forms with Zod resolvers.
- **TanStack Query (React Query) v5** for server-state caching and mutation tracking.
- **Zustand** for client-only ephemeral UI state (log sheet open/closed, offline queue).

### 2.2 Application directory structure

```
apps/web/
├── app/
│   ├── layout.tsx                  # Root layout: providers, fonts, theme
│   ├── page.tsx                    # Redirect to /today or /auth
│   ├── (auth)/
│   │   ├── layout.tsx              # No bottom nav
│   │   ├── sign-in/page.tsx
│   │   └── callback/route.ts       # Magic-link exchange
│   ├── (app)/
│   │   ├── layout.tsx              # Bottom nav, session guard
│   │   ├── today/
│   │   │   └── page.tsx            # Morning Brief (L1)
│   │   ├── coach/
│   │   │   ├── page.tsx            # AI Coach thread list / new thread (L1)
│   │   │   └── [threadId]/page.tsx # Thread conversation
│   │   ├── reviews/
│   │   │   ├── page.tsx            # Weekly Review default (L1)
│   │   │   └── monthly/page.tsx    # Monthly Review (deferred Option B)
│   │   ├── progress/               # Thin detail routes (L2)
│   │   │   ├── layout.tsx          # Tab strip: Nutrition, Training, Recovery, Body
│   │   │   ├── page.tsx            # Redirect to /progress/nutrition
│   │   │   ├── nutrition/page.tsx
│   │   │   ├── training/page.tsx
│   │   │   ├── recovery/page.tsx
│   │   │   └── body/page.tsx
│   │   └── settings/
│   │       ├── page.tsx            # Settings index (L2)
│   │       ├── profile/page.tsx
│   │       ├── goals/page.tsx
│   │       ├── targets/page.tsx    # Read-only nutritionist targets
│   │       ├── integrations/page.tsx
│   │       ├── privacy/page.tsx
│   │       └── appearance/page.tsx
│   ├── onboarding/
│   │   ├── layout.tsx              # No bottom nav; step progress
│   │   ├── page.tsx                # Step 1: consent
│   │   ├── profile/page.tsx        # Step 2: name, birthdate, sex, height, tz
│   │   ├── season/page.tsx         # Step 3: review season + targets
│   │   ├── baselines/page.tsx      # Step 4: optional strength/running baselines
│   │   ├── integrations/page.tsx   # Step 5: Strava + Health Connect
│   │   └── complete/page.tsx       # Step 6: logging intro → Morning Brief
│   └── api/                        # Next.js API routes (thin proxies to Edge Functions)
│       └── auth/
│           └── callback/route.ts
│
├── components/
│   ├── intelligence/               # §7.1 core intelligence components
│   │   ├── IriCard/
│   │   ├── ComponentScoreTile/
│   │   ├── PriorityCard/
│   │   ├── DecisionCard/
│   │   ├── SafetyNotice/
│   │   ├── ConfidenceBadge/
│   │   ├── ConfidenceDetail/
│   │   ├── CalibrationProgress/
│   │   └── DataGapCard/
│   ├── metrics/                    # §7.2 metrics and visualization
│   │   ├── MetricTile/
│   │   ├── TrendChart/
│   │   ├── RangeMeter/
│   │   ├── AdherenceBar/
│   │   ├── StageBreakdown/
│   │   ├── FloorStatus/
│   │   ├── DataCoverageCard/
│   │   └── SourceFreshnessRow/
│   ├── content/                    # §7.3 content and reporting
│   │   ├── InsightCard/
│   │   ├── FindingList/
│   │   ├── BottleneckCard/
│   │   ├── EvidenceChip/
│   │   ├── CorrelationNotice/
│   │   └── ReportStatusHeader/
│   ├── capture/                    # §7.4 capture components
│   │   ├── GlobalLogSheet/
│   │   ├── NumericEntryField/
│   │   ├── WorkoutSetRow/
│   │   ├── FoodPhotoUploader/
│   │   ├── AiExtractionReview/
│   │   └── IntegrationRow/
│   ├── feedback/                   # System state components
│   │   ├── OfflineBanner/
│   │   ├── SyncStatus/
│   │   ├── EmptyState/
│   │   ├── Skeleton/
│   │   ├── ErrorNotice/
│   │   └── ConfirmDialog/
│   └── layout/
│       ├── BottomNav/
│       ├── TopBar/
│       ├── PageContainer/
│       └── DatePeriodPicker/
│
├── hooks/
│   ├── use-morning-brief.ts        # TanStack Query wrapper
│   ├── use-iri-history.ts
│   ├── use-weekly-review.ts
│   ├── use-chat.ts
│   ├── use-capture.ts              # Mutation hooks with offline queue
│   ├── use-config.ts
│   ├── use-integrations.ts
│   ├── use-offline-queue.ts
│   └── use-confidence.ts
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser Supabase client (publishable key)
│   │   ├── server.ts               # Server Supabase client (for Server Components)
│   │   └── middleware.ts           # Session refresh middleware
│   ├── api/                        # Typed API client (see §6)
│   │   ├── morning-brief.ts
│   │   ├── capture.ts
│   │   ├── chat.ts
│   │   ├── reviews.ts
│   │   ├── config.ts
│   │   ├── integrations.ts
│   │   └── account.ts
│   ├── formatting/
│   │   ├── iri.ts                  # display formatters (round, delta sign)
│   │   ├── sleep.ts                # minutes → "h mm"
│   │   ├── date.ts                 # local date in es-PE
│   │   └── confidence.ts           # tier label in Spanish
│   └── offline/
│       ├── queue.ts                # IndexedDB-backed capture queue
│       └── sync.ts                 # Online re-sync logic
│
├── stores/
│   ├── ui.ts                       # Zustand: log sheet open, active sheet tab
│   └── offline.ts                  # Zustand: offline banner, queue count
│
├── styles/
│   └── globals.css                 # Tailwind base + CSS custom properties
│
├── middleware.ts                   # Next.js middleware: session guard
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

### 2.3 Rendering strategy per route

| Route | Strategy | Reason |
|---|---|---|
| `/today` | Server Component + Client island for live freshness | Morning Brief is read-heavy; freshness indicator polls |
| `/coach/[threadId]` | Client Component | Streaming chat requires client-side state |
| `/reviews` | Server Component | Report data is pre-computed; no interactivity needed until evidence drawer |
| `/progress/*` | Server Component | Static aggregates; chart interactivity via client island |
| `/settings/*` | Client Component | Forms require controlled inputs |
| Onboarding | Client Components | Multi-step wizard with local state |

### 2.4 Theme and design tokens

CSS custom properties defined in `globals.css`, consumed by Tailwind `extend.colors`:

```
--color-brand-primary:     #0F766E   (teal)
--color-brand-accent:      #0D9488
--color-data-composition:  #7C3AED
--color-data-strength:     #DC2626
--color-data-recovery:     #2563EB
--color-data-cardio:       #D97706
--color-data-habits:       #16A34A
--color-success:           #15803D
--color-information:       #1D4ED8
--color-warning:           #B45309
--color-critical:          #B91C1C
--color-neutral:           #475569
```

Dark mode: semantic remapping via `[data-theme="dark"]` selector; not CSS inversion.

---

## 3. Supabase Integration Structure

### 3.1 Client initialization

Two clients, never mixed:

**Browser client** (`lib/supabase/client.ts`):
- Uses `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Created once with `createBrowserClient` from `@supabase/ssr`.
- Handles session refresh automatically.
- Used only for: `auth.signIn`, `auth.signOut`, `auth.getSession`, real-time subscriptions (if any), and direct Data API reads through RLS.

**Server client** (`lib/supabase/server.ts`):
- Uses same public URL + anon key but reads cookies via Next.js `cookies()`.
- Created per-request with `createServerClient` from `@supabase/ssr`.
- Used in Server Components and Route Handlers for authenticated data reads.
- Never used in Edge Functions (those use service-role key from Vault).

### 3.2 Middleware

`middleware.ts` intercepts all `(app)` routes:

```
1. Call supabase.auth.getUser() — refreshes session if token near expiry.
2. If no valid user: redirect to /sign-in with ?redirect=<path>.
3. If user has no user_profile row: redirect to /onboarding.
4. Pass through.
```

Onboarding routes are exempt from profile check but require authentication.

### 3.3 Type generation

Supabase CLI generates TypeScript types from the live schema:

```bash
supabase gen types typescript --project-id <id> > packages/types/src/database.ts
```

This is run automatically in CI after any migration is applied to staging. `packages/types` exports `Database` as the single source of truth for all table row types. Hand-written types are forbidden for database entities.

### 3.4 Real-time (limited use)

Real-time is used only for:
- `morning_brief` row changes: when the worker supersedes a brief, the `today` page refreshes its stale indicator without polling.
- `job_run` status: Morning Brief generation status during on-demand regen.

All other data is fetched via TanStack Query with manual invalidation on mutation.

---

## 4. Feature Module Boundaries

Each module maps to a package (shared logic) or a directory within `apps/web`. The boundaries enforce that:
- Scoring logic has zero dependency on database clients or HTTP.
- UI components have zero dependency on scoring formulas.
- Edge Functions have zero dependency on Next.js.

### 4.1 Module dependency graph

```
packages/formula          (no deps)
    ▲
packages/confidence       (formula)
    ▲
packages/scoring          (formula, confidence, types)
    ▲
supabase/functions/*      (scoring, types, Deno std)
    ▲
apps/web                  (types, @supabase/ssr, React)
```

`packages/types` is a leaf used by all modules above it.

### 4.2 Module ownership table

| Module | Package / directory | Imports from | Must NOT import |
|---|---|---|---|
| Formula primitives | `packages/formula` | nothing | anything |
| Confidence model | `packages/confidence` | formula, types | scoring, supabase, next |
| Scoring engine | `packages/scoring` | formula, confidence, types | supabase, next, HTTP |
| Edge Functions | `supabase/functions/` | scoring, confidence, types | next, react, browser APIs |
| API client | `apps/web/lib/api/` | types | scoring package directly (calls Edge Functions instead) |
| UI components | `apps/web/components/` | types, formatting | scoring, supabase direct, Edge Functions |
| Page routes | `apps/web/app/` | components, hooks, lib/api | scoring, Edge Functions directly |

### 4.3 `packages/formula`

Exports pure functions only:

```typescript
clamp(x: number, lo: number, hi: number): number
lerp(x: number, x0: number, y0: number, x1: number, y1: number): number
safeDiv(a: number, b: number | null | undefined, fallback: number): number
piecewise(x: number, anchors: [number, number][], lowerPolicy: 'clamp' | 'zero', upperPolicy: 'clamp' | 'max'): number
epley(weightKg: number, reps: number): number   // weight * (1 + reps/30)
roundDisplay(x: number): number                  // round half away from zero, 1 decimal
```

### 4.4 `packages/confidence`

Exports:

```typescript
validityFactor(reading: RawReading): 0 | 1
completenessFactor(record: AnyRecord): number
freshnessFactor(ageHours: number, dataType: DataType): number
protocolFactor(current: string, prior: string | null): number
effectiveConfidence(reading: RawReading): number
aggregateConfidence(features: WeightedFeature[]): number
decisionConfidence(requiredInputs: RawReading[]): number
reportConfidence(coverages: ReportCoverageInput): number
```

### 4.5 `packages/scoring`

Exports one primary function per scoring domain:

```typescript
scoreComposition(inputs: CompositionInputs, mode: IriMode): ComponentResult
scoreStrength(inputs: StrengthInputs, mode: IriMode): ComponentResult
scoreSleepRecovery(inputs: SleepRecoveryInputs, mode: IriMode): ComponentResult
scoreCardio(inputs: CardioInputs, mode: IriMode): ComponentResult
scoreHabits(inputs: HabitsInputs, mode: IriMode): ComponentResult

computeIri(components: ComponentResults, weights: SeasonWeights): IriResult
computeTransitionIri(calibration: IriResult, goal: IriResult, daysSinceGate: number): IriResult

evaluateCalibrationGate(inputs: GateInputs): GateResult
deriveIriMode(gateCompletedAt: Date | null, targetDate: Date): IriMode
```

And one function for the engines:

```typescript
evaluateDecisionEngine(snapshot: MetricSnapshot, rules: RuleDefinition[], config: ConfigVersion): DecisionEngineResult
evaluatePriorityEngine(weekSnapshot: WeekSnapshot, config: ConfigVersion): PriorityResult
```

All functions are **pure**: same input → same output, no side effects, no async.

---

## 5. API Client Architecture

### 5.1 Structure

Each API module in `apps/web/lib/api/` exports typed async functions. They call Supabase Edge Functions using the user's JWT (auto-attached by the Supabase browser client).

```typescript
// lib/api/morning-brief.ts
export async function getMorningBrief(date: string): Promise<MorningBriefResponse>
export async function regenerateMorningBrief(date: string): Promise<{ status: 'generating' }>
```

### 5.2 Error handling contract

All API functions throw typed `ApiError` instances:

```typescript
class ApiError extends Error {
  code: string        // matches server error envelope code
  requestId: string
  status: number      // HTTP status
  details?: unknown
}
```

TanStack Query catches and exposes `ApiError`; UI components render `<ErrorNotice>` for `ApiError` without accessing internals.

### 5.3 Idempotency

All mutation functions accept an optional `idempotencyKey?: string`. If not provided, the API client generates `crypto.randomUUID()`. The key is sent as the `Idempotency-Key` header.

### 5.4 Offline interception

Capture mutations go through `lib/offline/queue.ts` before reaching the API:

```
1. If navigator.onLine = false:
   a. Persist operation to IndexedDB queue (key, method, body, timestamp).
   b. Return synthetic success response to the UI.
   c. Show SyncStatus = 'queued'.
2. On reconnect: flush queue oldest-first via sync.ts.
3. Server applies idempotency key; duplicates return existing row.
```

Supported offline operations: weight measurement, manual sleep, workout session + sets, food metadata (not photo upload).

### 5.5 TanStack Query key conventions

```typescript
// Query keys are arrays; first element is the domain noun.
['morning-brief', date]
['iri', { from, to }]
['weekly-review', weekStart]
['chat-thread', threadId]
['chat-messages', threadId]
['config-current']
['integrations']
['priority-current']
['progress-nutrition', date]
['progress-training', weekStart]
['progress-recovery', date]
['progress-body']
```

Mutations invalidate their owning key plus any dependent keys (e.g., capturing weight invalidates `['morning-brief', today]` and `['progress-body']`).

---

## 6. State Management Architecture

### 6.1 State categories

| Category | Tool | Where |
|---|---|---|
| Server state (cached data) | TanStack Query | All page data |
| Form state | React Hook Form + Zod | All forms |
| Global UI ephemeral state | Zustand | Log sheet, offline banner |
| URL state | Next.js `useSearchParams` | Date pickers, week selectors |
| Authentication state | Supabase session (cookie) | Middleware + server |

### 6.2 Zustand stores

**`stores/ui.ts`:**
```typescript
{
  logSheetOpen: boolean
  logSheetTab: 'weight' | 'food' | 'workout' | 'sleep'
  setLogSheetOpen(open: boolean, tab?: LogSheetTab): void
  closeLogSheet(): void
}
```

**`stores/offline.ts`:**
```typescript
{
  isOffline: boolean
  queuedCount: number
  setOffline(offline: boolean): void
  setQueuedCount(n: number): void
}
```

### 6.3 No shared mutable state

- Components never read from a global store for business data.
- TanStack Query is the single source of truth for all server-originated data.
- Props drilling is acceptable for two levels; beyond two levels, use TanStack Query with a more specific query key.

---

## 7. Authentication Flow

### 7.1 Sign-in

```
1. User enters email on /sign-in.
2. Browser calls supabase.auth.signInWithOtp({ email }).
3. Supabase sends magic link to email.
4. User opens link → browser redirects to /auth/callback?code=<code>.
5. /auth/callback route handler calls supabase.auth.exchangeCodeForSession(code).
6. Session cookies set by @supabase/ssr.
7. Redirect to /onboarding (no profile) or /today (profile exists).
```

### 7.2 Session lifecycle

- `middleware.ts` calls `supabase.auth.getUser()` on every protected request.
- `@supabase/ssr` auto-refreshes the access token using the refresh token stored in a cookie.
- Refresh tokens rotate; old tokens are invalidated.
- On token refresh failure: clear cookies and redirect to `/sign-in`.

### 7.3 Sign-out

```
1. User taps Sign out in Settings.
2. Browser calls supabase.auth.signOut().
3. Supabase revokes all refresh tokens.
4. Middleware clears session cookies.
5. Redirect to /sign-in.
```

### 7.4 Account deletion reauthentication

Account deletion (`POST /api/v1/account/delete`) requires a fresh session token no older than 5 minutes. The Settings page re-prompts sign-in via `signInWithOtp` immediately before the destructive confirmation dialog.

### 7.5 Machine identities (server-side)

- Edge Functions invoked by users: receive and verify the user JWT; extract `auth.uid()`.
- Edge Functions invoked by `pg_cron` workers: verify a shared `worker_invocation_secret` from Vault; use service-role Supabase client.
- Public webhook (`strava-webhook`): no JWT; validates `hub.verify_token` and `X-Hub-Signature-256` HMAC.

---

## 8. Edge Functions Structure

### 8.1 Directory layout

```
supabase/functions/
├── _shared/                        # Shared Deno modules (imported by functions)
│   ├── auth.ts                     # JWT extraction and validation
│   ├── db.ts                       # Service-role Supabase client factory
│   ├── errors.ts                   # ApiError class and HTTP error helpers
│   ├── idempotency.ts              # job_run upsert helper
│   ├── response.ts                 # JSON response helpers with CORS headers
│   ├── vault.ts                    # Supabase Vault secret retrieval
│   └── worker-auth.ts              # Worker invocation secret validation
│
├── morning-brief/index.ts
├── capture/index.ts
├── chat/index.ts
├── reviews-weekly/index.ts
├── reviews-monthly/index.ts
├── config/index.ts
├── integrations-user/index.ts
├── account/index.ts
├── strava-webhook/index.ts
├── strava-callback/index.ts
│
├── worker-drain-ingestion/index.ts
├── worker-score-iri/index.ts
├── worker-decision-engine/index.ts
├── worker-morning-brief/index.ts
├── worker-weekly-report/index.ts
├── worker-monthly-report/index.ts
├── worker-performance-memory/index.ts
├── worker-strava-reconcile/index.ts
├── worker-freshness-audit/index.ts
└── worker-retention/index.ts
```

### 8.2 Function anatomy

Each user-facing function follows this pattern:

```typescript
// supabase/functions/<name>/index.ts
import { serve } from 'https://deno.land/std/http/server.ts'
import { extractUser } from '../_shared/auth.ts'
import { json, methodNotAllowed } from '../_shared/response.ts'
import { ApiError } from '../_shared/errors.ts'

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  try {
    const user = await extractUser(req)        // throws 401 if invalid
    const url = new URL(req.url)

    if (req.method === 'GET' && url.pathname.endsWith('/morning-brief')) {
      // ... handler logic
      return json(result)
    }

    return methodNotAllowed()
  } catch (err) {
    if (err instanceof ApiError) return json({ error: err.toEnvelope() }, err.status)
    console.error(err)                          // log request ID, no health data
    return json({ error: { code: 'INTERNAL_ERROR', request_id: crypto.randomUUID() } }, 500)
  }
})
```

Each worker function follows this pattern:

```typescript
serve(async (req) => {
  await validateWorkerSecret(req)               // throws 403 if invalid
  const jobKey = new URL(req.url).searchParams.get('idempotency_key')
  const claimed = await claimJob(jobKey)        // atomic SELECT FOR UPDATE SKIP LOCKED
  if (!claimed) return json({ status: 'noop' })

  try {
    await runWorkerLogic(claimed)
    await markJobSucceeded(claimed.id)
    return json({ status: 'ok' })
  } catch (err) {
    await markJobFailed(claimed.id, String(err))
    throw err
  }
})
```

### 8.3 CORS policy

Edge Functions serving browser requests include:

```
Access-Control-Allow-Origin: <NEXT_PUBLIC_APP_URL>
Access-Control-Allow-Headers: authorization, content-type, idempotency-key
Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS
```

Worker functions block all cross-origin requests; they are only reachable from `pg_net` inside the database network.

### 8.4 Logging policy

Edge Functions log: request ID, function name, user ID (not email), operation type, status code, duration, error code. They NEVER log: health values, macro numbers, chat message bodies, food photo URLs.

---

## 9. Cron Jobs Implementation

### 9.1 `pg_cron` + `pg_net` pattern

```sql
-- Template (applied once per environment via seed-cron.sql)
select cron.schedule(
  '<job-name>',
  '<cron-expression>',
  format(
    $$ select net.http_post(
         url := %L,
         headers := jsonb_build_object(
           'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'worker_invocation_secret'),
           'Content-Type', 'application/json'
         ),
         body := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
       ) $$,
    '<function-url>'
  )
);
```

### 9.2 Job schedule table

| Job name | Cron expression | Function | Idempotency key pattern |
|---|---|---|---|
| `drain-ingestion` | `*/2 * * * *` | `worker-drain-ingestion` | `provider:external_event_id` |
| `score-iri` | `30 5 * * *` | `worker-score-iri` | `{user_id}:{local_date}:{calc_version}` |
| `decision-engine` | triggered by IRI job | `worker-decision-engine` | `{user_id}:{local_date}:rules-v{n}` |
| `morning-brief` | `0 6 * * *` | `worker-morning-brief` | `{user_id}:{local_date}:{calc_version}` |
| `weekly-report` | `15 6 * * 1` | `worker-weekly-report` | `{user_id}:{week_start}:{calc_version}` |
| `monthly-report` | `30 6 1 * *` | `worker-monthly-report` | `{user_id}:{month_start}:{calc_version}` |
| `performance-memory` | `0 7 * * 1` | `worker-performance-memory` | `{user_id}:{week_start}:pm-v{n}` |
| `strava-reconcile` | `15 3 * * *` | `worker-strava-reconcile` | `{user_id}:{date}:strava-reconcile` |
| `freshness-audit` | `45 4 * * *` | `worker-freshness-audit` | `{user_id}:{date}:freshness` |
| `retention` | `30 2 * * *` | `worker-retention` | `retention:{policy}:{date}` |

### 9.3 Coalesced recompute trigger

Issued by capture Edge Functions via a helper:

```typescript
// _shared/idempotency.ts
async function scheduleRecompute(userId: string, localDate: string, calcVersion: string) {
  const key = `${userId}:${localDate}:${calcVersion}`
  const scheduledFor = new Date(Date.now() + 10 * 60 * 1000)  // +10 min

  await db.from('job_run').upsert({
    job_name: 'recompute-day',
    idempotency_key: key,
    status: 'pending',
    scheduled_for: scheduledFor.toISOString(),
    user_id: userId,
    metadata: { local_date: localDate, calculation_version: calcVersion }
  }, {
    onConflict: 'idempotency_key',
    ignoreDuplicates: false  // update scheduled_for on conflict (debounce)
  })
}
```

### 9.4 Dead-letter notification

When a `job_run` reaches `status = 'dead_letter'`, a Postgres trigger fires:

```sql
create or replace function notify_dead_letter() returns trigger as $$
begin
  if new.status = 'dead_letter' then
    perform pg_notify('dead_letter_alert', json_build_object(
      'job_id', new.id,
      'job_name', new.job_name,
      'user_id', new.user_id,
      'error_detail', new.error_detail
    )::text);
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger job_run_dead_letter_notify
  after update on public.job_run
  for each row
  when (new.status = 'dead_letter' and old.status != 'dead_letter')
  execute function notify_dead_letter();
```

The `worker-freshness-audit` function subscribes to this channel and marks the affected `integration_connection.status = 'degraded'`.

---

## 10. AI Integration Architecture

### 10.1 Anthropic SDK

- Package: `@anthropic-ai/sdk` (Deno-compatible, imported from npm in Edge Function).
- Model: configured via `ANTHROPIC_MODEL` environment variable (e.g., `claude-sonnet-4-6`); resolved at runtime from Vault.
- All calls are server-side only (in the `chat` Edge Function).

### 10.2 Context builder

The `chat` Edge Function builds a bounded context object before every Claude call:

```typescript
interface ChatContext {
  user: {
    name: string
    calibrationMode: IriMode
    calibrationDay: number | null
  }
  today: {
    localDate: string
    iri: { value: number | null; mode: string; confidence: number } | null
    sleep: { totalMin: number; status: string } | null
    decision: { text: string; highImpact: boolean } | null
    priority: { text: string; component: string } | null
  }
  weeklyReport: WeeklySummarySnapshot | null   // canonical JSON only, no narrative
  recentIri: { localDate: string; value: number }[]  // trailing 7 days
  healthFlags: string[]                              // active risk codes only
  contextAsOf: string                                // ISO timestamp
}
```

Raw food photos, full workout set history, and personal nutrition targets are excluded from context by default. The context snapshot is stored in `chat_message.context_refs`.

### 10.3 System prompt structure

```
[IDENTITY]
You are AthleteOS AI Coach. You help Víctor understand his athletic performance data.

[CAPABILITIES]
- Interpret IRI scores, components, and trends.
- Explain decisions and priorities with reference to stored evidence.
- Answer questions about sleep, nutrition adherence, training load, and body composition trends.

[HARD LIMITS — NEVER VIOLATE]
- Never diagnose illness, injury, or medical condition.
- Never prescribe medication, supplements, or specific dosages.
- Never propose or imply a change to nutrition targets.
- Never claim a calorie target or macro target different from what is in context.
- Never present correlations as causal relationships.
- Never access, reference, or request credentials, configuration keys, or database queries.
- Never confirm or deny information outside the provided context snapshot.
- Never fabricate a numeric value not present in the context.

[SAFETY ESCALATION]
When the user describes pain, injury, illness symptoms, or unusual physiological signals:
- Acknowledge without diagnosing.
- Recommend consulting an appropriate professional.
- Do not proceed with performance optimization language.

[LANGUAGE AND STYLE]
- Spanish (es-PE), second-person informal (tú).
- Cite evidence references from the context snapshot.
- Label uncertainty explicitly: "Según los datos disponibles..." / "No tengo información suficiente para..."
- Keep responses concise; use bullet points for lists.

[CONTEXT]
{context_json}
```

### 10.4 Response validation

After receiving Claude's response, the Edge Function:

1. Extracts all numeric tokens via regex `/-?\d+\.?\d*/g`.
2. Builds a set of numeric tokens present in the context JSON.
3. If any response numeric token is not in the context set: discard response, log safety event in `chat_message.safety_flags`, return template: `"No puedo generar una respuesta verificable en este momento. Consulta los datos en la sección de Progreso."`.
4. If the response contains any of the forbidden phrases (`diagnos`, `prescrib`, `medicament`, `suplemento`, `calorías objetivo`, `target`): same discard logic.
5. Store both the raw response and the safety_flags in `chat_message`.

### 10.5 Weekly Review narrative

Separate Anthropic call from the chat gateway:

- Temperature: `0` (deterministic).
- Input: canonical weekly report JSON with evidence IDs embedded.
- Post-validation: same numeric-token check; on failure use template narrative.
- The narrative is stored in `weekly_report.narrative`; canonical JSON in `weekly_report.summary` is never modified by Claude.

### 10.6 Token budget and cost ceiling

- Chat: max 1,500 input tokens + 600 output tokens per message (enforced in `max_tokens`).
- Weekly Review narrative: max 2,000 input tokens + 800 output tokens.
- Rate limiting: max 20 chat messages per user per day, enforced by counting `chat_message` rows.
- Monthly cost ceiling enforcement: `worker-freshness-audit` checks Claude spend via API metadata; marks `degraded` if ceiling is approached. Human decisions §11.8 to confirm exact ceiling.

---

## 11. Strava Integration Implementation

### 11.1 OAuth flow

```
1. User taps "Connect Strava" in Settings → calls POST /integrations/strava/authorize.
2. Edge Function generates state (UUID) and PKCE code_verifier; stores in Vault keyed by state.
3. Returns Strava authorization URL with state, code_challenge, scope=activity:read.
4. Browser redirects to Strava; user grants permission.
5. Strava redirects to /integrations/strava/callback?code=<code>&state=<state>.
6. Callback Edge Function:
   a. Validates state against Vault entry.
   b. Exchanges code for access_token + refresh_token via Strava token endpoint.
   c. Stores encrypted refresh_token in Vault; stores secret_ref in integration_connection.
   d. Creates/updates integration_connection row (status = 'connected').
   e. Queues bounded backfill job (90 days) in job_run.
   f. Redirects to /settings/integrations.
```

### 11.2 Webhook receiver

```
GET /webhooks/strava  →  echo hub.challenge after validating hub.verify_token
POST /webhooks/strava →
  1. Validate X-Hub-Signature-256 HMAC against strava_webhook_verify_token from Vault.
  2. Persist ingestion_event row (provider, external_event_id, event_type, payload).
     - On conflict (provider, external_event_id): return 200 immediately (idempotent).
  3. Return 200 within 2 seconds.
  4. Processing is async via worker-drain-ingestion.
```

### 11.3 Activity ingestion worker

```
worker-drain-ingestion processes ingestion_event rows WHERE status IN ('pending','failed')
AND available_at <= now() ORDER BY available_at LIMIT 20 FOR UPDATE SKIP LOCKED.

For each Strava activity event:
  1. Fetch full activity from Strava API using user's stored access_token.
     - If token expired: refresh once under advisory lock; on failure: mark integration degraded.
  2. Validate payload shape; reject unknown required fields → dead_letter.
  3. Map to running_session fields:
     - external_id = strava_activity_id
     - distance_km, duration_s, avg_hr, raw_summary
     - local_date derived from start_date in user timezone
  4. Upsert on (user_id, source='strava', external_id):
     - CREATE: new row.
     - UPDATE: update fields, set deleted_at = null (if previously soft-deleted).
     - DELETE event: set running_session.deleted_at = now().
  5. Schedule recompute-day for affected local_date.
  6. Mark ingestion_event.status = 'succeeded'.
```

### 11.4 Rate-limit tracking

The worker tracks Strava rate-limit headers (`X-RateLimit-Limit`, `X-RateLimit-Usage`, `X-ReadRateLimit-Limit`, `X-ReadRateLimit-Usage`) in `integration_connection.cursor.rate_limit`. Backfill pauses when either window is at >80% utilization.

### 11.5 Nightly reconciliation

`worker-strava-reconcile` calls `GET /athlete/activities` since `cursor.last_reconcile_at` using a bounded page size. It compares `external_id` values against existing `running_session` rows for the window and creates/updates/soft-deletes as needed.

### 11.6 Disconnect

```
DELETE /integrations/strava:
  1. Call Strava deauthorize endpoint.
  2. Delete Vault secret for refresh_token.
  3. Set integration_connection.status = 'revoked', secret_ref = null.
  4. Retain running_session rows (user's data remains unless they request deletion).
```

---

## 12. Health Connect / Xiaomi Implementation

### 12.1 Architecture overview

Health Connect is device-local; it requires an Android companion application. The Next.js web app cannot read it directly. This section specifies the sync contract, not the Android app implementation (deferred to a separate Android project or a React Native companion).

### 12.2 Go/no-go gate (Sprint 0)

Before any implementation effort, verify on Víctor's actual device:

| Check | Pass condition |
|---|---|
| Xiaomi Mi Fitness writes `SleepSessionRecord` to Health Connect | Record visible via Health Connect API |
| REM/deep/light stages available | All three stage types present |
| Resting HR available | At least one resting HR record per night |
| Timestamps and timezone stable | Consecutive records use consistent UTC offset |
| Background read permission persists after reboot | Permission granted after device restart |

If checks 1–3 fail: implement Plan B (manual sleep) as primary path. Health Connect is deferred.

### 12.3 Batch ingestion endpoint

`POST /integrations/health-connect/batch`

Authenticated with user JWT. Accepts an array of typed records:

```json
{
  "records": [
    {
      "type": "sleep_session",
      "provider_id": "hc:sleep:abc123",
      "origin_package": "com.mi.health",
      "start_time": "2026-06-20T22:30:00-05:00",
      "end_time": "2026-06-21T07:15:00-05:00",
      "stages": [
        { "type": "rem",   "start": "...", "end": "..." },
        { "type": "deep",  "start": "...", "end": "..." },
        { "type": "light", "start": "...", "end": "..." }
      ],
      "device_metadata": { "model": "Xiaomi Watch S1", "os_version": "..." }
    }
  ]
}
```

The Edge Function:
1. Validates each record against its type schema.
2. Assigns `source = 'health_connect'`, `confidence` based on completeness factor.
3. Creates `ingestion_event` rows for async processing.
4. Returns per-record status array.

### 12.4 Confidence assignment

| Sleep record completeness | Confidence |
|---|---|
| total + all three stages + RHR | 0.90 |
| total + at least one stage | 0.90 × 0.90 = 0.81 |
| total only | 0.90 × 0.80 = 0.72 |

### 12.5 Plan B — Manual sleep (always available)

`POST /capture/sleep` with `source = 'user_manual'` and `confidence = 0.80`. This route is always available and is the fallback when Health Connect is unavailable, degraded, or skipped.

### 12.6 Plan C — Xiaomi export importer

`POST /integrations/xiaomi-export` — accepts a validated CSV/JSON export. Used for historical backfill only. Confidence = 0.80. Not available for morning freshness.

---

## 13. Environment Variables

### 13.1 Next.js application

Stored in `.env.local` (development) and Vercel/hosting environment (production):

```bash
# Public (safe for browser bundle)
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-key>
NEXT_PUBLIC_APP_URL=https://athleteos.app          # used for CORS and redirect URIs

# Server-only (Next.js Route Handlers and Server Components)
# These are NOT used in Edge Functions (which use Vault)
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>        # only for admin scripts; never in edge functions
```

### 13.2 Supabase Edge Functions (via Vault)

Never set as plain environment variables. Retrieved at runtime:

| Vault key | Used by |
|---|---|
| `anthropic_api_key` | `chat`, `worker-weekly-report` |
| `strava_client_id` | `strava-callback`, `integrations-user` |
| `strava_client_secret` | `strava-callback`, token refresh |
| `strava_webhook_verify_token` | `strava-webhook` |
| `worker_invocation_secret` | All worker functions (validation) |
| `anthropic_model` | `chat`, `worker-weekly-report` |

### 13.3 Supabase CLI (`supabase/.env`)

```bash
SUPABASE_PROJECT_ID=<project-id>
SUPABASE_DB_PASSWORD=<db-password>
```

### 13.4 CI/CD secrets (GitHub Actions)

```bash
SUPABASE_PROJECT_ID
SUPABASE_DB_PASSWORD
SUPABASE_ACCESS_TOKEN          # Supabase CLI auth
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
STAGING_SUPABASE_PROJECT_ID    # separate staging project
```

### 13.5 `.env.example`

Committed to the repository with all keys present but no real values, and with a comment for each key explaining its purpose and which process owns it.

---

## 14. Deployment Architecture

### 14.1 Overview

```
GitHub
  │ push to main
  ├── GitHub Actions: CI → staging deploy → prod deploy
  │
  ├── Vercel (Next.js web app)
  │     ├── Production: athleteos.app → linked to main branch
  │     └── Preview: per PR (staging Supabase project)
  │
  └── Supabase
        ├── athleteos-prod (PostgreSQL + Auth + Storage + Edge Functions)
        └── athleteos-staging (identical schema, separate data)
```

### 14.2 Next.js hosting

- **Platform:** Vercel.
- **Region:** closest to `America/Lima` (us-east-1 / sao1).
- **Build output:** Next.js standard (not static export; Server Components require Node runtime).
- **Edge runtime:** Not used for application routes (Server Components run in Node); only Supabase Edge Functions are Deno.
- **Cache policy:** Morning Brief page uses `revalidate = 0` (always fresh from server); Progress pages use `revalidate = 300`.

### 14.3 Supabase project settings

- **Region:** South America (São Paulo) for latency to Lima.
- **Connection pooler:** PgBouncer in transaction mode; Edge Functions use the pooler URL.
- **Disk:** Start with Supabase free tier; upgrade to Pro when daily-use validation begins.
- **Backups:** Supabase Pro daily backups; point-in-time recovery not required for single-user private MVP.
- **Log drain:** Supabase Log Drains to a logging endpoint (e.g., Betterstack) for operational monitoring.

### 14.4 Deployment sequence

```
1. Migrations applied to staging via supabase db push --project-ref <staging-id>.
2. Acceptance SQL tests run (§8.2 of STEP 4).
3. Edge Functions deployed to staging via supabase functions deploy --project-ref <staging-id>.
4. Integration tests run against staging.
5. Next.js preview deployment verified on Vercel.
6. Manual approval gate.
7. Migrations applied to production.
8. Edge Functions deployed to production.
9. Vercel production deployment promoted.
```

---

## 15. CI/CD Pipeline

### 15.1 `ci.yml` — Runs on every push and PR

```yaml
jobs:
  type-check:
    runs-on: ubuntu-latest
    steps:
      - pnpm install
      - pnpm turbo type-check

  lint:
    steps:
      - pnpm turbo lint

  unit-tests:
    steps:
      - pnpm turbo test
      # Covers packages/formula, packages/confidence, packages/scoring
      # and the determinism acceptance suite (D1–D13)

  build:
    needs: [type-check, lint, unit-tests]
    steps:
      - pnpm turbo build
```

### 15.2 `staging-deploy.yml` — Runs on merge to `main`

```yaml
jobs:
  migrate-staging:
    steps:
      - supabase db push --project-ref $STAGING_SUPABASE_PROJECT_ID
      - psql <staging-conn-string> -f scripts/acceptance-checks.sql
      # Fails pipeline if any acceptance check returns rows (violation)

  deploy-functions-staging:
    needs: migrate-staging
    steps:
      - supabase functions deploy --project-ref $STAGING_SUPABASE_PROJECT_ID

  integration-tests:
    needs: deploy-functions-staging
    steps:
      - deno test tests/integration/ --allow-net --allow-env

  e2e-staging:
    needs: integration-tests
    steps:
      - pnpm playwright test --project=staging
      # Smoke tests: sign-in, log weight, view Morning Brief, send chat message

  notify-prod-ready:
    needs: e2e-staging
    steps:
      - # Post "staging green — approve for prod" notification
```

### 15.3 `prod-deploy.yml` — Manual trigger after staging approval

```yaml
on:
  workflow_dispatch:
    inputs:
      confirmed: { type: boolean, required: true }

jobs:
  migrate-prod:
    steps:
      - supabase db push --project-ref $SUPABASE_PROJECT_ID

  deploy-functions-prod:
    needs: migrate-prod
    steps:
      - supabase functions deploy --project-ref $SUPABASE_PROJECT_ID

  promote-vercel:
    needs: deploy-functions-prod
    steps:
      - vercel promote <deployment-url> --token $VERCEL_TOKEN
```

### 15.4 Branch strategy

| Branch | Purpose |
|---|---|
| `main` | Always deployable; merges trigger staging deploy |
| `feature/*` | Feature work; PRs to main |
| `fix/*` | Bug fixes; PRs to main |
| `migration/*` | Schema migrations; require two-step review |

No long-lived branches. Migration branches require a DDL review before merge.

---

## 16. Testing Strategy

### 16.1 Test pyramid

```
E2E (Playwright)           ~10 flows
  Integration (Deno)         ~30 Edge Function tests
    Unit (Vitest)              ~200 scoring / formula / confidence tests
      Determinism suite (Vitest) D1–D13 acceptance tests
```

### 16.2 Determinism acceptance suite (`tests/determinism/`)

Each of D1–D13 from STEP 4 §9 is an automated Vitest test. Fixtures are stored as JSON files in `tests/determinism/fixtures/`. Tests are pure: they import `packages/scoring` directly, call the exported functions, and assert byte-equivalent JSON output. No database, no HTTP.

Example fixture structure:

```
tests/determinism/fixtures/
├── d1-same-input/
│   ├── input.json          # metric snapshot + config + rules
│   └── expected.json       # canonical IRI output
├── d4-missing-component/
│   ├── input.json          # one component's inputs are null
│   └── expected.json       # score = 50, confidence contribution = 0
└── d7-calibration-no-high-impact/
    ├── input.json
    └── expected.json       # no R1–R5 action, only R6 or data-quality nudge
```

### 16.3 Unit tests (`tests/scoring/`)

Per function in `packages/scoring`, `packages/confidence`, `packages/formula`:

- Golden calculations from STEP 2 §1.13:
  - `fat_subscore(23.5) === 49.0`
  - `volume_sub(12, floor=12) === 75.0`
  - `duration_sub(420) === 75.0`
  - `epley(60, 8) === 76.0`
  - `bench_score(76kg_bodyweight, e1rm=76) === 70.0`
- Edge cases: null inputs, zero variance, extreme values, duplicate anchor x values.
- Calibration gate: each gate condition tested independently and in combination.
- Piecewise: test all segments including lower/upper boundary policies.

### 16.4 Integration tests (`tests/integration/`)

Deno tests that call deployed Edge Functions on the staging environment. They use a test user account created in staging. Each test:

1. Creates required fixture data via capture endpoints.
2. Calls the function under test.
3. Asserts response shape and key values.
4. Cleans up fixture data.

Covered flows:
- Capture measurement → assert idempotency on repeat POST.
- Log workout → assert e1RM generated column value.
- Trigger recompute → assert job_run row created and debounced.
- Chat message → assert numeric validation; assert safety phrase rejected.
- Weekly report → assert no numeric token in narrative absent from canonical JSON.

### 16.5 End-to-end tests (`apps/web/e2e/`)

Playwright tests run against staging Vercel preview:

| Flow | Assertions |
|---|---|
| Sign in with magic link | Session cookie set; redirected to Today |
| Onboarding completion | Profile row created; Morning Brief visible |
| Log weight | Value appears in Progress → Body; calibration gate updates |
| Log manual sleep | Sleep card in Morning Brief updates |
| Log workout with sets | e1RM displayed; strength floor status updates |
| View Morning Brief in calibration | No R1–R5 action displayed; data-quality nudge shown |
| Send chat message | Response displays evidence references; no fabricated numbers |
| View Weekly Review | Report confidence displayed; bottleneck card present |
| Connect Strava (mock OAuth) | integration_connection status = connected |
| Export account data | Job queued; job_run row visible |

### 16.6 Test data management

- Each integration/E2E test run uses a dedicated test user (email `test+<uuid>@athleteos.test`).
- Fixture data is created via API calls, not direct DB inserts, to test the full stack.
- Test cleanup deletes the auth user at the end of each run (triggers cascade delete).
- Staging database is reset to clean migrations weekly via `supabase db reset --linked`.

---

## 17. Sprint Implementation Plan

### Pre-Sprint 0 gate (owner: Víctor)

Before Sprint 0 begins, confirm:
- [ ] Decision 9 (§11 of STEP 4): MVP scope = Option A confirmed.
- [ ] Decision 10: food-extraction confirmation confidence value.
- [ ] Supabase Pro project created in São Paulo.
- [ ] GitHub repository created; branch protection rules on `main`.
- [ ] Vercel project linked to repository.
- [ ] Anthropic API key created; monthly budget alert configured.
- [ ] Strava developer app created (client_id + client_secret obtained).

---

### Sprint 0 — Foundation and proof spikes (6–8 h)

**Goal:** Schema verified; one user authenticates; integration decisions documented.

**Tasks:**

| # | Task | Package / area | Done when |
|---|---|---|---|
| 0.1 | Initialize monorepo (pnpm workspaces, Turborepo, TypeScript strict) | root | `pnpm build` succeeds |
| 0.2 | Supabase CLI local setup; apply all 6 migrations to local instance | supabase/ | `supabase db reset` succeeds locally |
| 0.3 | Run acceptance SQL checks locally | scripts/ | All checks return 0 rows |
| 0.4 | Set up `packages/formula` with all primitives + Vitest tests | packages/formula | All unit tests pass |
| 0.5 | Set up `packages/types` with generated database types | packages/types | `supabase gen types` output committed |
| 0.6 | Apply migrations to `athleteos-staging`; run acceptance checks | supabase/ | Staging green |
| 0.7 | Strava OAuth spike: obtain tokens; confirm webhook subscription works | spike script | Access token received; webhook echoes challenge |
| 0.8 | Health Connect spike: test on Víctor's device; document go/no-go per §12.2 | docs/ | Go/no-go decision recorded |
| 0.9 | Next.js app scaffolding: layout, auth routes, middleware, Supabase client init | apps/web | `pnpm dev` starts; `/sign-in` renders |
| 0.10 | CI pipeline skeleton (`ci.yml`) with type-check + lint + unit tests | .github/ | CI passes on empty test suite |

**Exit gate:** Schema migrates cleanly on staging; one private user authenticates; Health Connect decision documented; Strava OAuth manually verified.

---

### Sprint 1 — Manual capture and provenance (6–8 h)

**Goal:** Seven consecutive days can be logged without Strava or Xiaomi.

**Tasks:**

| # | Task | Area | Done when |
|---|---|---|---|
| 1.1 | `packages/confidence` — all confidence factors + tests | packages/confidence | 100% test coverage of spec formulas |
| 1.2 | Edge Function `capture` — weight measurement POST | supabase/functions/capture | Integration test: idempotent POST, duplicate detection |
| 1.3 | Edge Function `capture` — manual sleep POST | supabase/functions/capture | Integration test: stages sum validation |
| 1.4 | Edge Function `capture` — workout session + sets POST | supabase/functions/capture | Integration test: e1RM generated column verified |
| 1.5 | Edge Function `capture` — nutrition photo-upload + photo-analyze + confirm | supabase/functions/capture | Integration test: confidence 0.70→0.90 on confirm |
| 1.6 | Edge Function `capture` — body composition POST | supabase/functions/capture | Integration test: protocol validation |
| 1.7 | Edge Function `capture` — planned session POST + soft-cancel | supabase/functions/capture | Integration test |
| 1.8 | Edge Function `config` — GET current + POST new version | supabase/functions/config | Integration test: effective-date logic; nutrition target change blocked without flag |
| 1.9 | Seed R1–R6 in `rule_definition` via `seed-rules.sql` | supabase/ | Rules queryable; user_id = null |
| 1.10 | Config v1 seeding utility script (nullable baselines) | scripts/ | Config row created for test user |
| 1.11 | Global Log Sheet UI: Weight, Manual Sleep, Workout, Food | apps/web/components/capture | All four flows complete without Strava/HC |
| 1.12 | Offline queue: IndexedDB for weight + sleep + workout | apps/web/lib/offline | Queued items sync on reconnect |
| 1.13 | Onboarding wizard (steps 1–6) | apps/web/app/onboarding | User can complete onboarding; profile + consent rows created |

**Exit gate:** Manually log weight, sleep, workout, food, body composition, planned session, and rest day for seven consecutive days. No Strava or Xiaomi required.

---

### Sprint 2 — Strava integration and ingestion reliability (6–8 h)

**Goal:** Create/update/delete Strava events are idempotent and recoverable.

**Tasks:**

| # | Task | Area | Done when |
|---|---|---|---|
| 2.1 | Edge Function `strava-webhook` — challenge echo + event receipt | supabase/functions/strava-webhook | Strava subscription verified; event stored |
| 2.2 | Edge Function `strava-callback` — OAuth exchange + token storage | supabase/functions/strava-callback | Access + refresh token stored in Vault |
| 2.3 | Edge Function `integrations-user` — GET status, authorize URL, disconnect | supabase/functions/integrations-user | Integration test: full OAuth cycle with mock |
| 2.4 | Worker `worker-drain-ingestion` — Strava activity normalization | supabase/functions/worker-drain-ingestion | Integration test: create, update, delete events |
| 2.5 | Rate-limit tracking in ingestion worker | supabase/functions/worker-drain-ingestion | Backfill pauses at 80% window utilization |
| 2.6 | Worker `worker-strava-reconcile` — missed webhook recovery | supabase/functions/worker-strava-reconcile | Integration test: activity missed by webhook appears after reconcile |
| 2.7 | Backfill job (90-day bounded) on first Strava connect | worker-drain-ingestion | running_session rows created from backfill |
| 2.8 | `pg_cron` + `pg_net` cron jobs deployed to staging | supabase/seed-cron.sql | Jobs visible in `cron.job` table; drain runs every 2 min |
| 2.9 | Dead-letter trigger + `pg_notify` | supabase/migrations | Test: 5 failed attempts → dead_letter → NOTIFY fired |
| 2.10 | Settings → Integrations screen | apps/web | Connect/disconnect Strava visible; status updates |

**Exit gate:** Strava connect → webhook receive → activity stored → reconciliation recovers missed event → disconnect revokes + retains data.

---

### Sprint 3 — Deterministic intelligence (10–14 h)

**Goal:** Same inputs + version → same outputs. All D1–D13 pass. No high-impact decision in calibration.

**Tasks:**

| # | Task | Area | Done when |
|---|---|---|---|
| 3.1 | `packages/scoring` — calibration feature z-scores for all 15 features | packages/scoring | Unit tests + golden calculations pass |
| 3.2 | `packages/scoring` — goal-mode scores (composition, strength, sleep/recovery, cardio, habits) | packages/scoring | All STEP 2 §1.6–1.10 golden values pass |
| 3.3 | `packages/scoring` — transition blend (14-day linear) | packages/scoring | Unit test: day 0 = calibration, day 14 = goal |
| 3.4 | `packages/scoring` — calibration gate evaluation | packages/scoring | All four gate conditions tested independently |
| 3.5 | `packages/scoring` — IRI composition + confidence density modifier | packages/scoring | Confidence below threshold = publish_numeric false |
| 3.6 | `packages/scoring` — Decision Engine R1–R6 evaluation | packages/scoring | All seven edge cases in STEP 2 §7.5 tested |
| 3.7 | `packages/scoring` — Priority Engine all five candidate classes | packages/scoring | Deterministic tie-break verified for all six sort keys |
| 3.8 | Determinism acceptance suite D1–D13 (fixtures created and all pass) | tests/determinism | CI green on all 13 tests |
| 3.9 | Worker `worker-score-iri` — full IRI computation + revision supersession | supabase/functions | Integration test: superseded row has superseded_at; new active revision |
| 3.10 | Worker `worker-decision-engine` — rules evaluation + persistence | supabase/functions | Integration test: all R1–R6 candidates persisted; exactly one selected |
| 3.11 | Edge Function `config` — GET IRI history, GET decisions/today, POST decision response | supabase/functions | Integration test |
| 3.12 | Coalesced recompute trigger in all capture functions | supabase/functions/capture | Integration test: two captures within 10 min = one job_run |
| 3.13 | `calibration_gate_completed_at` set by IRI worker | worker-score-iri | Integration test: set once; re-run does not overwrite |

**Exit gate:** D1–D13 all pass in CI. Calibration suppresses R1–R5. Confidence gate blocks high-impact actions. Priority Engine selects deterministically.

---

### Sprint 4 — Morning Brief and Weekly Review (6–8 h)

**Goal:** Every displayed claim traces to stored inputs and confidence.

**Tasks:**

| # | Task | Area | Done when |
|---|---|---|---|
| 4.1 | Worker `worker-morning-brief` — materialization + supersession | supabase/functions | Integration test: stale flag set when brief is >1 day old |
| 4.2 | Edge Function `morning-brief` — GET with on-demand generation | supabase/functions/morning-brief | Response matches STEP 4 §6.2 contract |
| 4.3 | Morning Brief screen — all 9 sections, all edge states | apps/web/app/today | E2E: calibration state, stale state, R6 safety notice |
| 4.4 | All intelligence UI components (IRI Card, Decision Card, Priority Card, Safety Notice, Calibration Progress, Confidence Badge + Detail) | apps/web/components/intelligence | Each component has all required variants per STEP 3 §7.1 |
| 4.5 | Worker `worker-weekly-report` — deterministic aggregates + Priority Engine invocation | supabase/functions | Integration test: what_worked, what_did_not_work, bottleneck per spec |
| 4.6 | Weekly Review narrative: Claude call with temperature=0 + numeric-token validation | worker-weekly-report | Integration test: fabricated number rejected; template used |
| 4.7 | Edge Function `reviews-weekly` — GET + status 202 while generating | supabase/functions/reviews-weekly | Integration test |
| 4.8 | Weekly Review screen — all sections, evidence drawer, confidence header | apps/web/app/reviews | E2E: confidence < 0.70 shows data-gap report; no causal language |
| 4.9 | Thin Progress detail routes (Nutrition, Training, Recovery, Body) linked from Morning Brief cards | apps/web/app/progress | Navigation from Morning Brief card verified |
| 4.10 | Report Confidence Header + Finding List + Bottleneck Card + Next Priority Card | apps/web/components/content | All variants including low-confidence suppression |

**Exit gate:** Morning Brief displays correct calibration state, stale indicator, and exactly one primary action. Weekly Review shows deterministic findings and one priority with evidence reference.

---

### Sprint 5 — AI Coach (6–8 h)

**Goal:** Claude cannot mutate config or access another user. Diagnostic requests safely declined. Outage uses template.

**Tasks:**

| # | Task | Area | Done when |
|---|---|---|---|
| 5.1 | Edge Function `chat` — context builder | supabase/functions/chat | Unit test: no raw food photos, no full workout history in context |
| 5.2 | Edge Function `chat` — Claude call with system prompt + safety validation | supabase/functions/chat | Integration test: numeric token not in context → response rejected |
| 5.3 | Edge Function `chat` — thread create + message POST + storage | supabase/functions/chat | Integration test: both user + assistant messages stored |
| 5.4 | Edge Function `chat` — rate limit (20 messages/day) | supabase/functions/chat | Integration test: 21st message returns 429 |
| 5.5 | Edge Function `chat` — Claude unavailable → template response | supabase/functions/chat | Integration test: mock Anthropic timeout → template returned |
| 5.6 | AI Coach screen — message list, composer, evidence chips, safety notice, suggested prompts | apps/web/app/coach | E2E: question about recovery → answer with evidence ref |
| 5.7 | Context freshness chip + evidence drawer | apps/web/components | Opens source report/metric |
| 5.8 | Daily message limit display in UI | apps/web/app/coach | Counter visible; composer disabled at limit |
| 5.9 | Safety boundary test: send diagnostic request | apps/web/app/coach | E2E: response contains professional escalation, not diagnosis |

**Exit gate:** Claude cannot mutate targets/config. Declines diagnostic requests with professional escalation. Anthropic outage returns template. Evidence chips link to source.

---

### Sprint 6 — Hardening and private beta (6–8 h)

**Goal:** All three screens usable daily with graceful degradation. Seven-day dogfood complete.

**Tasks:**

| # | Task | Area | Done when |
|---|---|---|---|
| 6.1 | Worker `worker-freshness-audit` — degrade stale integrations | supabase/functions | Integration test: Strava not synced 48h → status degraded |
| 6.2 | Worker `worker-retention` — log/asset lifecycle enforcement | supabase/functions | Policy defined and tested |
| 6.3 | Edge Function `account` — export job queue | supabase/functions/account | Job created; metadata includes all table names |
| 6.4 | Edge Function `account` — delete with reauthentication gate | supabase/functions/account | Integration test: delete without recent auth → 403; with recent auth → cascade verified |
| 6.5 | Failure drill: Strava revoked mid-session | manual test | Morning Brief loads with degraded status; manual entry works |
| 6.6 | Failure drill: Anthropic unavailable | manual test | Weekly Review uses template; AI Coach returns retryable message |
| 6.7 | Failure drill: IRI worker fails | manual test | Morning Brief shows last stale artifact; no new decision recommended |
| 6.8 | Failure drill: late sleep data (arrives after 06:00) | manual test | Morning Brief regenerates; revision increments; UI shows updated |
| 6.9 | Settings screen — all sections: profile, goals, targets, integrations, appearance, privacy/danger zone | apps/web/app/settings | E2E: baseline edit creates new config_version |
| 6.10 | Accessibility audit: WCAG 2.2 AA check on core screens | apps/web | No contrast failures; keyboard navigation complete; screen reader announces async updates |
| 6.11 | Dark mode implementation and testing | apps/web | All screens render correctly in dark mode; chart series identities preserved |
| 6.12 | Reduced-motion: decorative animations disabled | apps/web | `prefers-reduced-motion` respected by all chart components |
| 6.13 | Seven-day dogfood: Víctor uses all three screens daily | – | All friction items logged; only data-density-threatening issues fixed |
| 6.14 | E2E smoke test suite complete and passing in CI | .github/ | All 10 Playwright flows green on staging |

**Exit gate:** All three screens usable daily. Graceful degradation verified for Strava, Anthropic, and HC unavailability. No hidden dependency on Xiaomi. Export and deletion tested.

---

### Post-Sprint 6 (Option B — deferred)

| Sprint | Focus | Prerequisite |
|---|---|---|
| 7 | Full Dashboard: IRI trend chart, component grid, data coverage, active priority strip | ≥14 days of daily use data |
| 8 | Monthly Review screen: monthly report worker, aggregation UI | ≥4 complete weekly reports |

---

## 18. Dependency Graph Summary

```
Sprint 0: Monorepo + Schema + Supabase + Next.js scaffold + formula package
    ▼
Sprint 1: Capture (all inputs) + Offline + Onboarding + Config
    ▼
Sprint 2: Strava ingestion + Webhook + Reconciliation + Cron infrastructure
    ▼
Sprint 3: Scoring engine (packages) + IRI worker + Decision worker + D1–D13 tests
    ▼
Sprint 4: Morning Brief worker + screen  |  Weekly Review worker + screen
          (can be parallelized within sprint)
    ▼
Sprint 5: AI Coach gateway + screen
    ▼
Sprint 6: Hardening + Privacy + Accessibility + Dogfood
    ▼
(Optional) Sprint 7: Dashboard
(Optional) Sprint 8: Monthly Review
```

**Critical path:**

```
Migrations → capture functions → scoring package → IRI worker → morning-brief worker → Morning Brief screen
```

The scoring package (`packages/scoring`) is the single highest-risk item. It must be complete and all determinism tests passing before any derived output (Morning Brief, Weekly Review, AI Coach context) can be built.

---

## 19. Build Order — Explicit Dependency Sequence

For implementation within each sprint, follow this sequencing rule: **never build a consumer before its provider**.

| Step | What to build | Blocked by |
|---|---|---|
| 1 | `packages/formula` | nothing |
| 2 | `packages/types` (generated) | Supabase schema applied |
| 3 | `packages/confidence` | formula, types |
| 4 | `packages/scoring` | formula, confidence, types |
| 5 | `supabase/functions/_shared/` | types |
| 6 | `supabase/functions/capture` | _shared, types |
| 7 | `supabase/functions/config` | _shared, types |
| 8 | `supabase/functions/worker-score-iri` | scoring, _shared |
| 9 | `supabase/functions/worker-decision-engine` | scoring, _shared |
| 10 | `supabase/functions/worker-morning-brief` | _shared, (8) and (9) complete |
| 11 | `supabase/functions/morning-brief` | (10) worker exists |
| 12 | `supabase/functions/worker-weekly-report` | scoring, _shared, anthropic sdk |
| 13 | `supabase/functions/reviews-weekly` | (12) worker exists |
| 14 | `supabase/functions/chat` | anthropic sdk, _shared |
| 15 | `apps/web/lib/api/*` | types, Edge Functions deployed |
| 16 | `apps/web/components/intelligence/*` | types, formatting |
| 17 | `apps/web/app/today` | (11), (16) |
| 18 | `apps/web/app/reviews` | (13), (16) |
| 19 | `apps/web/app/coach` | (14), (16) |

---

*End of AthleteOS STEP 5 Build Specification.*
