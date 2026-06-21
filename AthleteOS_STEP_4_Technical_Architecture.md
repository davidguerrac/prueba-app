# AthleteOS — STEP 4 Technical Architecture Finalization

**Version:** 1.0  
**Status:** Final architecture — ready for implementation  
**Owner:** Víctor Guerra  
**Architecture date:** 2026-06-21  
**Calculation version:** `athleteos-fs-1.0`  
**Source documents:** STEP 1 TDD, STEP 1 DDL, STEP 2 Functional Specification, STEP 3 UX Specification

---

## 0. STEP 3 Blocker Resolution

All four blockers identified in STEP 3 §9.1 are resolved here before any implementation begins.

### 0.1 Blocker 1 — `planned_session` model

**Decision:** Add `planned_session` as a new table in the first migration that precedes Rule R3/R4 implementation. R3 and the planned-session branch of R4 evaluate false until at least one row exists. No other table changes are required.

See §3.2 for DDL.

### 0.2 Blocker 2 — Revision / supersession strategy

**Decision:** Use a `revision` integer column (1-based, incrementing) plus a `superseded_at` timestamptz column on `iri_history`, `priority`, `weekly_report`, `monthly_report`, and correctable source records. Uniqueness constraints are widened to include `revision`. The active row is the one with `superseded_at IS NULL` and the highest revision for a given natural key.

- The STEP 1 unique constraints on `(user_id, local_date, calculation_version)` etc. are replaced with `(user_id, local_date, calculation_version, revision)`.
- A partial unique index `WHERE superseded_at IS NULL` enforces that at most one active revision exists per natural key.
- Old rows are never deleted; `superseded_at` is set when a newer revision is created.

See §3.3 for affected DDL changes.

### 0.3 Blocker 3 — Calibration gate completion persistence

**Decision:** Add a `calibration_gate_completed_at` timestamptz column to `user_profile`. It is set once by the IRI scoring job the first time all gate conditions pass, and never overwritten. All calibration state machine logic derives `mode` from this field.

`user_profile.calibration_started_at` already exists (STEP 1); the new column is additive.

See §3.4 for DDL.

### 0.4 Blocker 4 — Correction / soft-deletion provenance on source tables

**Decision:** Add `superseded_by uuid REFERENCES <same_table>(id)` and `deleted_at timestamptz` to the five correctable source tables: `measurement`, `sleep`, `nutrition_log`, `workout_session`, `workout_set`. Rows are never physically deleted by user correction; they are soft-deleted or chained. Hard deletes via account deletion cascade remain.

See §3.5 for DDL.

### 0.5 Blocker 5 — Morning Brief persistence

**Decision:** Persist Morning Brief as a materialized read-model row in a new `morning_brief` table. Rationale:

- Stale-brief UX requires a stored artifact with its own timestamp.
- Regeneration after late data needs a target record to update.
- Avoids re-aggregating multiple tables on every mobile load.
- Revision pattern (§0.2) applies: each regeneration increments `revision`.

See §3.6 for DDL.

---

## 1. Technical Design Document

### 1.1 Architecture decision (reaffirmed)

AthleteOS remains a **modular monolith** on Supabase. No microservices are introduced in MVP. The boundary between modules is enforced by code conventions and Edge Function routing, not by separate deployments.

The seven modules and their ownership are unchanged from STEP 1 §1.3 with one addition:

| Module | Owns | New in STEP 4 |
|---|---|---|
| Identity & consent | `user_profile`, `user_consent`, account lifecycle | `calibration_gate_completed_at` |
| Configuration | `config_version`, effective-dating, baselines | — |
| Capture | `measurement`, `sleep`, `nutrition_log`, `workout_session`, `workout_set`, `planned_session` | `planned_session`, soft-delete fields |
| Ingestion | `ingestion_event`, normalization, dedup, retry | — |
| Scoring | `iri_history`, confidence, `morning_brief` | `morning_brief`, revision fields |
| Decision & Priority | `rule_definition`, `decision_log`, `priority` | revision/supersession on `priority` |
| Reports & Chat | `weekly_report`, `monthly_report`, `chat_thread`, `chat_message`, `performance_memory` | revision fields on reports |

### 1.2 System boundaries (updated diagram)

```
Next.js (mobile-first web)
  │ user JWT (publishable key only)
  ├── Supabase Data API ──► RLS-protected rows (read models, chat, capture)
  └── Edge Functions (server-side only)
        ├── /api/v1/morning-brief         ← read model + optional regen
        ├── /api/v1/chat/*                ← Claude gateway
        ├── /api/v1/reviews/*             ← report read + regen trigger
        ├── /api/v1/capture/*             ← mutations with provenance
        ├── /api/v1/config/*              ← versioned config management
        ├── /api/v1/integrations/*        ← OAuth + token lifecycle
        ├── /api/v1/webhooks/strava       ← public, signature-verified
        ├── /api/v1/account/*             ← export / deletion
        └── workers (invoked by pg_cron)
              ├── drain-ingestion-queue
              ├── score-iri
              ├── run-decision-engine
              ├── materialize-morning-brief
              ├── generate-weekly-report
              ├── generate-monthly-report
              ├── strava-reconcile
              └── retention-enforcement
                       │ service-role key (never in browser)
                       ▼
               PostgreSQL + Storage
                 ├── source records (with provenance/soft-delete)
                 ├── planned sessions
                 ├── versioned config and rules
                 ├── IRI / decisions / priorities (with revision)
                 ├── morning brief read model
                 ├── reports / chat audit (with revision)
                 └── durable event and job queues

Android bridge ── Health Connect ──► /api/v1/integrations/health-connect/batch
Strava ── webhook/OAuth ───────────► /api/v1/webhooks/strava
```

### 1.3 Data flow (revised for STEP 4)

1. Source sends or user records data.
2. Ingestion boundary assigns idempotency key, persists `ingestion_event` before work.
3. Worker validates, writes typed row with `source`, `confidence`, `measured_at`.
4. Write triggers coalesced `recompute-day` job (debounced 10 min).
5. IRI job resolves effective `config_version`, computes components, stores immutable `inputs_snapshot` in `iri_history` (new revision if prior active row exists for same key).
6. Decision Engine evaluates versioned rules, persists all candidates and exactly one selection in `decision_log`.
7. `materialize-morning-brief` worker assembles read-model row in `morning_brief`.
8. Priority Engine runs after Weekly Review; persists one `priority` row.
9. Weekly Review job persists deterministic JSON in `weekly_report`; optionally sends canonical JSON to Claude for narrative.

### 1.4 Determinism commitment

All derived outputs include: `config_version_id`, `calculation_version`, `inputs_snapshot`, `calculated_at`, `revision`. Recomputation is idempotent per natural key + revision. New formula → new `calculation_version`; old rows are not rewritten.

### 1.5 Security model (unchanged from STEP 1 §1.8)

No changes. `planned_session`, `morning_brief` and new columns follow existing RLS patterns.

---

## 2. MVP Scope Decision

### 2.1 Option A — True MVP (three core screens + support)

**Screens:** Morning Brief, AI Coach, Weekly Review + Global Log sheet + Settings + thin metric detail routes (Nutrition, Training, Sleep & Recovery, Body Composition as read-only detail routes linked from Morning Brief cards).

**What is excluded:** Full Dashboard, Monthly Review screen, rich historical exploration.

| Dimension | Detail |
|---|---|
| Development effort | ~7 sprints × 6–8 h = 50–56 h focused work |
| Risks | Missing Progress context may cause AI Coach answers to feel disconnected from current status; users cannot self-serve trend inspection between reviews |
| Dependencies | All STEP 3 blockers resolved; `planned_session` needed for R3/R4 but not for initial screens |
| Implementation order | Sprint 0 foundation → Sprint 1 capture → Sprint 2 Strava → Sprint 3 scoring → Sprint 4 Morning Brief + Weekly Review → Sprint 5 AI Coach → Sprint 6 hardening |

### 2.2 Option B — MVP+ (all ten screens)

**Screens:** All of Option A plus full Dashboard, Monthly Review.

| Dimension | Detail |
|---|---|
| Development effort | +2–3 additional sprints (~16–24 h) after Option A |
| Risks | Dashboard risks competing with Morning Brief's action focus; Monthly Review requires ≥8 weeks of data to be meaningful; building both before first-user validation wastes cycles |
| Dependencies | Option A complete + ≥4 weeks of daily data for Monthly Review to be non-empty |
| Implementation order | Option A first, then Sprint 7 Dashboard, Sprint 8 Monthly Review |

### 2.3 Recommendation

**Build Option A first.** Lock the three core screens, logging flows, Settings and thin detail routes. Validate daily use. Add Dashboard and Monthly Review in a follow-on iteration after first-user data confirms value. This matches STEP 3 §9.4 and the STEP 1 sprint plan.

The remainder of this document specifies the full architecture that supports both options; Option A simply defers rendering certain screens.

---

## 3. Final PostgreSQL Schema

### 3.1 Base schema (STEP 1 DDL unchanged)

The STEP 1 DDL (`AthleteOS_STEP_1_DDL.sql`) is the canonical base migration. All additions below are delivered as subsequent numbered migrations.

### 3.2 Migration 002 — `planned_session`

```sql
begin;

create table public.planned_session (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  local_date   date not null,
  type         text not null check (type in ('running','strength','other')),
  planned_distance_km  numeric(8,3) check (planned_distance_km > 0),
  planned_working_sets integer check (planned_working_sets > 0),
  source       text not null default 'user_manual',
  confidence   numeric(4,3) not null default 0.95 check (confidence between 0 and 1),
  created_at   timestamptz not null default now(),
  cancelled_at timestamptz,
  check (type != 'running' or planned_distance_km is not null
         or planned_working_sets is null)
);

alter table public.planned_session enable row level security;

create policy planned_session_select_own on public.planned_session
  for select to authenticated using ((select auth.uid()) = user_id);
create policy planned_session_insert_own on public.planned_session
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy planned_session_update_own on public.planned_session
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy planned_session_delete_own on public.planned_session
  for delete to authenticated using ((select auth.uid()) = user_id);

create index planned_session_user_date_idx
  on public.planned_session(user_id, local_date);

commit;
```

### 3.3 Migration 003 — Revision / supersession on derived tables

```sql
begin;

-- iri_history: widen unique key to include revision
alter table public.iri_history
  add column revision integer not null default 1 check (revision > 0),
  add column superseded_at timestamptz;

drop index if exists iri_history_user_date_idx; -- recreated below

-- New natural-key constraint includes revision
alter table public.iri_history
  drop constraint iri_history_user_id_local_date_calculation_version_key;
alter table public.iri_history
  add constraint iri_history_natural_key unique (user_id, local_date, calculation_version, revision);

-- Exactly one active revision per (user_id, local_date, calculation_version)
create unique index iri_active_revision_idx
  on public.iri_history(user_id, local_date, calculation_version)
  where superseded_at is null;

create index iri_history_user_date_idx
  on public.iri_history(user_id, local_date desc);

-- priority
alter table public.priority
  add column revision integer not null default 1 check (revision > 0),
  add column superseded_at timestamptz,
  add column supersession_reason text;

alter table public.priority
  drop constraint priority_user_id_week_start_key;
alter table public.priority
  add constraint priority_natural_key unique (user_id, week_start, revision);

create unique index priority_active_revision_idx
  on public.priority(user_id, week_start)
  where superseded_at is null;

-- weekly_report
alter table public.weekly_report
  add column revision integer not null default 1 check (revision > 0),
  add column superseded_at timestamptz,
  add column supersession_reason text;

alter table public.weekly_report
  drop constraint weekly_report_user_id_week_start_key;
alter table public.weekly_report
  add constraint weekly_report_natural_key unique (user_id, week_start, revision);

create unique index weekly_report_active_revision_idx
  on public.weekly_report(user_id, week_start)
  where superseded_at is null;

-- monthly_report
alter table public.monthly_report
  add column revision integer not null default 1 check (revision > 0),
  add column superseded_at timestamptz,
  add column supersession_reason text;

alter table public.monthly_report
  drop constraint monthly_report_user_id_month_start_key;
alter table public.monthly_report
  add constraint monthly_report_natural_key unique (user_id, month_start, revision);

create unique index monthly_report_active_revision_idx
  on public.monthly_report(user_id, month_start)
  where superseded_at is null;

commit;
```

### 3.4 Migration 004 — Calibration gate persistence

```sql
begin;

alter table public.user_profile
  add column calibration_gate_completed_at timestamptz;

-- Commentary: set once by the IRI scoring job; never overwritten.
-- Mode derivation:
--   calibration_gate_completed_at IS NULL  -> calibration
--   local_date < calibration_gate_completed_at::date + 14 -> transition
--   otherwise -> goal

commit;
```

### 3.5 Migration 005 — Soft-delete / supersession on source tables

```sql
begin;

-- measurement
alter table public.measurement
  add column deleted_at timestamptz,
  add column superseded_by uuid references public.measurement(id);

create index measurement_active_idx
  on public.measurement(user_id, metric_type, measured_at desc)
  where deleted_at is null;

-- sleep
alter table public.sleep
  add column deleted_at timestamptz,
  add column superseded_by uuid references public.sleep(id);

create index sleep_active_idx
  on public.sleep(user_id, local_date desc)
  where deleted_at is null;

-- nutrition_log
alter table public.nutrition_log
  add column deleted_at timestamptz,
  add column superseded_by uuid references public.nutrition_log(id);

create index nutrition_active_idx
  on public.nutrition_log(user_id, local_date desc)
  where deleted_at is null;

-- workout_session
alter table public.workout_session
  add column deleted_at timestamptz,
  add column superseded_by uuid references public.workout_session(id);

create index workout_session_active_idx
  on public.workout_session(user_id, local_date desc)
  where deleted_at is null;

-- workout_set inherits soft-delete via session cascade;
-- direct correction creates a new set row; old row is soft-deleted.
alter table public.workout_set
  add column deleted_at timestamptz;

commit;
```

### 3.6 Migration 006 — `morning_brief` read model

```sql
begin;

create table public.morning_brief (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.user_profile(id) on delete cascade,
  local_date          date not null,
  revision            integer not null default 1 check (revision > 0),
  superseded_at       timestamptz,

  -- Scoring inputs snapshot
  iri_value           numeric(6,3),
  iri_delta           numeric(6,3),
  iri_mode            public.iri_mode not null,
  iri_confidence      numeric(4,3),
  publish_numeric     boolean not null default false,
  calibration_day     integer,
  gate_shortfalls     jsonb not null default '[]'::jsonb,

  -- Sleep
  sleep_total_min     integer,
  sleep_status        text,
  sleep_confidence    numeric(4,3),
  sleep_source        text,

  -- Energy
  energy_estimate     numeric(5,1),
  energy_label        text,

  -- Priority & decision
  priority_id         uuid references public.priority(id),
  priority_text       text,
  decision_id         uuid references public.decision_log(id),
  decision_text       text,
  decision_high_impact boolean,

  -- Risk codes
  risk_codes          text[] not null default '{}',

  -- Freshness
  source_freshness    jsonb not null default '{}'::jsonb,

  -- Metadata
  calculation_version text not null,
  config_version_id   uuid not null references public.config_version(id),
  generated_at        timestamptz not null default now(),
  is_stale            boolean not null default false,

  constraint morning_brief_natural_key unique (user_id, local_date, revision)
);

create unique index morning_brief_active_idx
  on public.morning_brief(user_id, local_date)
  where superseded_at is null;

create index morning_brief_user_date_idx
  on public.morning_brief(user_id, local_date desc);

alter table public.morning_brief enable row level security;

create policy morning_brief_select_own on public.morning_brief
  for select to authenticated using ((select auth.uid()) = user_id);

commit;
```

### 3.7 Complete domain group summary

| Group | Tables | New in STEP 4 |
|---|---|---|
| Identity/governance | `user_profile`, `user_consent`, `config_version` | `calibration_gate_completed_at` on profile |
| Inputs | `measurement`, `sleep`, `nutrition_log`, `workout_session`, `workout_set`, `running_session`, `body_composition`, `injury_illness`, `life_event`, `storage_asset` | `deleted_at`, `superseded_by` on five tables |
| Planned | `planned_session` | new table |
| Integrations/ops | `integration_connection`, `ingestion_event`, `job_run` | — |
| Intelligence | `rule_definition`, `iri_history`, `priority`, `decision_log`, `performance_memory` | `revision`, `superseded_at` on `iri_history`, `priority` |
| Experience | `weekly_report`, `monthly_report`, `morning_brief`, `chat_thread`, `chat_message` | `morning_brief` new; `revision`, `superseded_at` on reports |

---

## 4. Final Entity Relationship Diagram

```
auth.users
  │ 1:1
  └── user_profile ──────────────────────────────────────────────────────┐
        │ (calibration_gate_completed_at, calibration_started_at)        │
        │                                                                 │
        ├──1:N── config_version ◄── iri_history.config_version_id        │
        │                                │                               │
        │                                └──1:N── iri_history            │
        │                                          (revision, superseded)│
        │                                                                 │
        ├──1:N── measurement (deleted_at, superseded_by self)            │
        ├──1:N── sleep       (deleted_at, superseded_by self)            │
        ├──1:N── running_session                                         │
        ├──1:N── body_composition                                        │
        ├──1:N── injury_illness                                          │
        ├──1:N── life_event                                              │
        ├──1:N── storage_asset ──────────────────────────────────────────┘
        │              │ (id, user_id) composite FK
        │              └──1:N── nutrition_log (deleted_at, superseded_by self)
        │
        ├──1:N── workout_session (deleted_at, superseded_by self)
        │              │ (id, user_id) composite FK
        │              └──1:N── workout_set (deleted_at)
        │
        ├──1:N── planned_session
        │
        ├──1:N── integration_connection
        ├──1:N── ingestion_event
        ├──1:N── job_run
        │
        ├──1:N── rule_definition ◄── decision_log.rule_definition_id
        │
        ├──1:N── iri_history (revision, superseded_at)
        ├──1:N── priority    (revision, superseded_at) ◄── morning_brief.priority_id
        ├──1:N── decision_log ◄────────────────────────── morning_brief.decision_id
        ├──1:N── performance_memory
        │
        ├──1:N── morning_brief (revision, superseded_at)
        │              └── config_version FK
        │
        ├──1:N── weekly_report  (revision, superseded_at)
        ├──1:N── monthly_report (revision, superseded_at)
        │
        ├──1:N── chat_thread
        │              │ (id, user_id) composite FK
        │              └──1:N── chat_message
        │
        └──1:N── user_consent
```

---

## 5. Supabase Architecture

### 5.1 Projects and environments

| Environment | Purpose | Notes |
|---|---|---|
| `athleteos-dev` | Local development | Supabase CLI local instance |
| `athleteos-staging` | Pre-prod validation | Mirrors prod; DDL acceptance tests run here first |
| `athleteos-prod` | Production | Single Supabase project; one user in private MVP |

### 5.2 Auth

- Email magic link (primary); email/password as fallback.
- `user_profile.id = auth.users.id`; profile is created via `handle_new_user` trigger on `auth.users INSERT`.
- Session handling: Next.js `@supabase/ssr` with server-side cookie management; publishable key only in browser bundle.

### 5.3 Database

- PostgreSQL 15 via Supabase managed hosting.
- Extensions: `pgcrypto` (already in STEP 1), `pg_cron` (for scheduled jobs), `pg_net` (for Edge Function invocation from cron).
- All migrations are numbered and versioned under `supabase/migrations/`.
- Migration naming: `YYYYMMDDHHMMSS_description.sql`.

### 5.4 Storage

- Single private bucket: `athleteos-private`.
- Path structure: `{user_id}/{purpose}/{yyyy-mm}/{uuid}.{ext}`.
- Purposes: `food-photos`, `body-assets`.
- RLS policies from STEP 1 are unchanged.
- Signed upload URLs generated by Edge Function; browser never holds service key.
- Food photo retention: governed by user-configured retention period (pending decision §11.6).

### 5.5 Edge Functions

All functions run Deno. They are grouped by caller identity:

**User-JWT functions** (called from browser via Supabase client or fetch with bearer token):

| Function | Path | Description |
|---|---|---|
| `morning-brief` | `/api/v1/morning-brief` | Return or generate today's brief |
| `chat` | `/api/v1/chat/*` | Claude gateway |
| `reviews-weekly` | `/api/v1/reviews/weekly` | Return or trigger weekly report |
| `reviews-monthly` | `/api/v1/reviews/monthly` | Return or trigger monthly report |
| `capture` | `/api/v1/capture/*` | All user-facing mutations |
| `config` | `/api/v1/config/*` | Read active config; create new version |
| `integrations-user` | `/api/v1/integrations/*` | OAuth authorize, status, revoke |
| `account` | `/api/v1/account/*` | Export, delete, consents |

**Public functions** (no user JWT; provider-verified):

| Function | Path | Description |
|---|---|---|
| `strava-webhook` | `/api/v1/webhooks/strava` | Subscription challenge + event receiver |
| `strava-callback` | `/api/v1/integrations/strava/callback` | OAuth code exchange |

**Worker functions** (invoked by `pg_cron` via `pg_net`; service-role key in Vault):

| Function | Schedule | Description |
|---|---|---|
| `worker-drain-ingestion` | every 2 min | Process `ingestion_event` queue |
| `worker-score-iri` | daily 05:30 + coalesced | Compute IRI; supersede prior revision |
| `worker-decision-engine` | after IRI success | Evaluate rules; persist candidates + selection |
| `worker-morning-brief` | daily 06:00 | Materialize/supersede `morning_brief` row |
| `worker-weekly-report` | Mon 06:15 | Generate `weekly_report`; invoke Priority Engine |
| `worker-monthly-report` | 1st 06:30 | Generate `monthly_report` |
| `worker-performance-memory` | Mon 07:00 | Qualified findings after ≥8 weeks |
| `worker-strava-reconcile` | daily 03:15 | Missed webhook recovery |
| `worker-freshness-audit` | daily 04:45 | Degrade stale integrations |
| `worker-retention` | daily 02:30 | Lifecycle enforcement |

### 5.6 Secrets and Vault

All secrets live in Supabase Vault, never in environment variables committed to source:

| Secret key | Used by |
|---|---|
| `anthropic_api_key` | `chat` function |
| `strava_client_secret` | `strava-callback`, token refresh |
| `strava_webhook_verify_token` | `strava-webhook` |
| `worker_invocation_secret` | All `pg_net` cron invocations |

### 5.7 `pg_cron` job definitions

```sql
-- Run after migrations are applied (service-role migration)
select cron.schedule('drain-ingestion', '*/2 * * * *',
  $$select net.http_post(url:='https://<project>.supabase.co/functions/v1/worker-drain-ingestion',
    headers:='{"Authorization":"Bearer <worker_secret>"}'::jsonb) $$);

select cron.schedule('score-iri', '30 5 * * *',
  $$select net.http_post(...worker-score-iri...) $$);

-- (remaining jobs follow the same pattern)
```

Cron definitions are stored in `supabase/seed-cron.sql` and applied once per environment.

---

## 6. API Specification

### 6.1 Conventions (from STEP 1, reaffirmed)

- Base: `/api/v1`
- Auth: Bearer Supabase JWT for user endpoints; provider-specific for webhooks.
- Timestamps: RFC 3339 UTC; `local_date` where meaningful.
- Mutations accept `Idempotency-Key` header.
- Cursor pagination for histories (`?cursor=<opaque>&limit=<n>`).
- Error envelope:

```json
{
  "error": {
    "code": "ENUM_CODE",
    "message": "Human-readable detail.",
    "request_id": "uuid",
    "details": {}
  }
}
```

### 6.2 Morning Brief

#### `GET /api/v1/morning-brief`

Query params: `date` (YYYY-MM-DD, default today in user timezone).

Returns the active (non-superseded) `morning_brief` row for the date. If none exists and date is today, generates synchronously from the latest IRI snapshot.

**Response 200:**
```json
{
  "local_date": "2026-06-21",
  "revision": 1,
  "iri": {
    "value": 54.2,
    "delta": 1.8,
    "mode": "calibration",
    "confidence": 0.83,
    "confidence_tier": "medium",
    "publish_numeric": true,
    "calibration_day": 18,
    "gate_shortfalls": []
  },
  "sleep": {
    "total_min": 431,
    "status": "adequate",
    "confidence": 0.90,
    "source": "xiaomi_health_connect",
    "freshness": "current"
  },
  "energy": {
    "estimate": 68.0,
    "label": "moderate"
  },
  "priority": {
    "id": "uuid",
    "text": "Registrar sueño de forma consistente.",
    "component": "habits"
  },
  "decision": {
    "id": "uuid",
    "text": "Añadir una porción de proteína en el almuerzo.",
    "high_impact": false,
    "action_score": 12
  },
  "risks": [],
  "source_freshness": {
    "strava": "2026-06-20T23:10:00Z",
    "sleep": "2026-06-21T07:15:00Z"
  },
  "is_stale": false,
  "generated_at": "2026-06-21T11:00:00Z",
  "config_version_id": "uuid",
  "calculation_version": "athleteos-fs-1.0"
}
```

**Response 202:** Brief is generating; body contains `{ "status": "generating", "retry_after": 5 }`.

**Response 200 with `is_stale: true`:** Prior artifact returned; `generated_at` is the timestamp of that artifact.

### 6.3 Capture endpoints

#### `POST /api/v1/capture/measurements`

Body:
```json
{
  "metric_type": "weight",
  "value": 78.5,
  "unit": "kg",
  "measured_at": "2026-06-21T07:00:00-05:00",
  "source": "user_manual",
  "confidence": 0.95,
  "metadata": {}
}
```
Response 201 with created row. Triggers coalesced `recompute-day` job.

#### `POST /api/v1/capture/sleep`

Body:
```json
{
  "local_date": "2026-06-21",
  "total_min": 431,
  "rem_min": 90,
  "deep_min": 60,
  "light_min": 250,
  "awakenings": 2,
  "source": "user_manual",
  "confidence": 0.80,
  "measured_at": "2026-06-21T07:15:00-05:00"
}
```
Response 201. Detects duplicate by `(user_id, local_date, source, external_id)`; returns 409 with existing row ID if exact duplicate, 200 with correction prompt if same date/source but different values.

#### `POST /api/v1/capture/workouts`

Body:
```json
{
  "local_date": "2026-06-21",
  "is_rest_day": false,
  "session_type": "strength",
  "started_at": "2026-06-21T18:00:00-05:00",
  "sets": [
    { "exercise_key": "bench_press", "set_no": 1, "reps": 8, "weight_kg": 60, "rpe": 8 }
  ]
}
```
Response 201 with session + sets created. `e1RM` is a generated column. Validates `not is_rest_day OR sets is empty`.

#### `POST /api/v1/capture/planned-sessions`

Body:
```json
{
  "local_date": "2026-06-22",
  "type": "running",
  "planned_distance_km": 14.0
}
```
Response 201.

#### `DELETE /api/v1/capture/planned-sessions/{id}`

Soft-cancels via `cancelled_at = now()`. Response 204.

#### `POST /api/v1/capture/nutrition/photo-upload`

Returns a signed upload URL and `asset_id`. Browser uploads directly to Storage.

#### `POST /api/v1/capture/nutrition/photo-analyze`

Body: `{ "asset_id": "uuid", "meal": "lunch", "measured_at": "..." }`  
Creates `nutrition_log` row with `confidence = 0.70`, `user_confirmed = false`, `ai_extraction = <pending>`. Queues AI analysis job. Returns 202 with log ID.

#### `PATCH /api/v1/capture/nutrition/{id}/confirm`

Body: `{ "kcal": 520, "protein_g": 38, "carbs_g": 45, "fat_g": 18 }`  
Raises confidence to 0.90, sets `user_confirmed = true`. Supersedes prior row with corrected values if fields changed. Response 200.

#### `POST /api/v1/capture/body-composition`

Standard body-composition fields. Creates row; triggers `recompute-day` for affected calibration gate.

#### `PATCH /api/v1/capture/measurements/{id}`

Correction: creates a new `measurement` row, sets `superseded_by` on the old row and `deleted_at = now()`. Never in-place overwrites.

### 6.4 Configuration and intelligence

#### `GET /api/v1/config/current`

Returns active `config_version` plus completeness flags (`strength_baseline_complete`, `running_baseline_complete`).

#### `POST /api/v1/config/versions`

Transactionally closes active version and inserts new one. Validates nutrition-target changes require `nutritionist_authorized: true` metadata in request body.

#### `GET /api/v1/iri`

Query: `from=YYYY-MM-DD&to=YYYY-MM-DD`. Returns active revisions only. Each entry includes `revision`, `mode`, `confidence`, `components`.

#### `GET /api/v1/decisions/today`

Returns selected `decision_log` entry for today. Non-sensitive rationale only.

#### `POST /api/v1/decisions/{id}/response`

Body: `{ "accepted": true }`. Records user response. Does not select a second action.

#### `GET /api/v1/priorities/current`

Returns active `priority` row for the current week.

### 6.5 Reviews

#### `GET /api/v1/reviews/weekly`

Query: `week_start=YYYY-MM-DD`. Returns active revision. Status `pending` returns 202 with `retry_after`.

#### `GET /api/v1/reviews/monthly`

Query: `month_start=YYYY-MM-DD`. Same pattern.

### 6.6 Chat

#### `POST /api/v1/chat/threads`

Creates thread. Response 201 with `{ "thread_id": "uuid" }`.

#### `POST /api/v1/chat/threads/{id}/messages`

Body: `{ "content": "¿Qué limita mi recuperación?" }`

Server: builds bounded context (latest IRI, sleep summary, weekly report, active priority; no raw images or full history by default), calls Anthropic Claude with system prompt enforcing no-mutation / no-diagnosis policy, validates response contains no unsupported numeric tokens, stores both messages, returns:

```json
{
  "message_id": "uuid",
  "content": "...",
  "context_as_of": "2026-06-21T15:00:00Z",
  "safety": { "medical_disclaimer": true, "escalated": false },
  "evidence_refs": [{ "type": "weekly_report", "id": "uuid" }]
}
```

### 6.7 Integrations

#### `GET /api/v1/integrations`

Connection status and freshness per provider. Never returns tokens.

#### `POST /api/v1/integrations/strava/authorize`

Returns OAuth URL with state/PKCE.

#### `GET /api/v1/integrations/strava/callback`

Server-side code exchange; stores encrypted refresh token via Vault; queues bounded backfill (90 days).

#### `POST /api/v1/webhooks/strava`

Validates `X-Hub-Signature` and verify token. Stores compact `ingestion_event`. Returns 200 within 2 seconds.

#### `GET /api/v1/webhooks/strava`

Subscription challenge echo.

#### `POST /api/v1/integrations/health-connect/batch`

Authenticated batch. Body: array of typed records with original provider IDs, origin package, timestamps, device metadata.

#### `DELETE /api/v1/integrations/{provider}`

Revokes provider (calls revocation endpoint), marks connection `revoked`, soft-deletes tokens from Vault.

### 6.8 Account / privacy

#### `POST /api/v1/account/export`

Queues export job. Returns `{ "job_id": "uuid" }`.

#### `POST /api/v1/account/delete`

Requires `Authorization: Bearer <recent-auth-token>` (max 5 min old). Sequence: revoke all integrations → delete Storage objects → trigger Supabase Auth user deletion (cascade deletes all rows).

#### `GET /api/v1/consents` / `POST /api/v1/consents`

Versioned consent ledger. POST body: `{ "consent_type": "...", "policy_version": "...", "granted": true }`.

---

## 7. Background Jobs Architecture

### 7.1 Queue model

Two Postgres-backed queues (already in STEP 1 DDL):

- `ingestion_event` — external provider events (Strava, Health Connect).
- `job_run` — scheduled and triggered internal jobs.

All jobs use `idempotency_key` (unique constraint). Concurrent execution of the same key results in one winner; others exit `success-noop`.

### 7.2 Job lifecycle

```
pending → processing → succeeded
                    ↘ failed (retryable) → pending (with backoff)
                                        ↘ dead_letter (after 5 attempts)
```

Backoff schedule (from STEP 1 §5.4): immediate, +1 min, +5 min, +30 min, +6 h, then `dead_letter`.

### 7.3 Coalesced recompute

When a source record is written, the capture Edge Function inserts a `job_run` row:

```
job_name = 'recompute-day'
idempotency_key = '{user_id}:{local_date}:{calculation_version}'
scheduled_for = now() + interval '10 minutes'
```

If a row with that key already exists and is pending, the `scheduled_for` is updated to `now() + 10 minutes` (debounce). The `worker-score-iri` function is then triggered at `scheduled_for`.

### 7.4 Worker: `worker-score-iri`

```
1. Claim pending recompute-day jobs (SELECT ... FOR UPDATE SKIP LOCKED).
2. For each claimed job:
   a. Resolve config_version effective at day_end.
   b. Compute all five components using STEP 2 formulas.
   c. Compute IRI_confidence and apply density modifier.
   d. Determine mode using calibration_gate_completed_at.
   e. If gate newly complete: set user_profile.calibration_gate_completed_at.
   f. Build inputs_snapshot.
   g. BEGIN transaction:
      - Find active iri_history row for (user_id, local_date, calculation_version).
      - If exists: set superseded_at = now(), create new row with revision+1.
      - If not: create row with revision = 1.
      COMMIT.
   h. Insert job_run for decision engine with scheduled_for = now().
3. Mark job succeeded.
```

### 7.5 Worker: `worker-decision-engine`

```
1. For target (user_id, local_date):
   a. Build immutable metric snapshot.
   b. Evaluate health-veto predicates (R6).
   c. If mode = calibration: suppress R1–R5; emit R6 safety_notice only; exit.
   d. Evaluate all enabled rules; materialize candidates.
   e. Apply confidence gate; reject below threshold.
   f. Apply floor and health-veto filters.
   g. Sort by §3.7 tie-break sequence.
   h. Select at most one action.
   i. Persist all evaluated candidates (selected + rejected) in decision_log.
   j. If none: emit deterministic fallback nudge.
2. Insert job_run for morning-brief materialization.
```

### 7.6 Worker: `worker-morning-brief`

```
1. Resolve active iri_history, decision_log selection, priority for (user_id, local_date).
2. Compute sleep_status, energy_estimate per STEP 2 §5.3.
3. Resolve risk_codes from active conditions.
4. BEGIN transaction:
   - Find active morning_brief for (user_id, local_date).
   - If exists: set superseded_at = now(), insert with revision+1.
   - If not: insert with revision = 1.
   COMMIT.
```

### 7.7 Worker: `worker-weekly-report`

```
1. Aggregate STEP 2 §6.3 deterministic fields for week_start.
2. Evaluate what_worked / what_did_not_work using §6.4 / §6.5 rules.
3. Identify bottleneck per §6.6.
4. Run Priority Engine → persist one priority row.
5. Optionally call Claude for narrative under §6.9 contract.
   - Temperature = 0.
   - Post-validate: reject any numeric token absent from canonical JSON.
   - On failure: use template narrative.
6. BEGIN transaction:
   - Supersede prior active weekly_report revision.
   - Insert new report with narrative.
   COMMIT.
```

### 7.8 Worker: `worker-strava-reconcile`

```
1. For each connected Strava user:
   a. Read cursor.last_reconcile_at from integration_connection.
   b. List activities since cursor via Strava API (rate-limit aware).
   c. For each: compare external_id against running_session; create/update/soft-delete.
   d. Update cursor.
```

### 7.9 Dead-letter handling

- Dead-letter items set `status = 'dead_letter'` in `ingestion_event` or `job_run`.
- `integration_connection.status` is updated to `degraded` if the dead-letter is provider-related.
- Operational alert: a Postgres `NOTIFY` on channel `dead_letter_alert` is emitted; external monitoring (Supabase Log Drains or a Slack webhook Edge Function) consumes it.

---

## 8. Migration Strategy

### 8.1 Migration file structure

```
supabase/
  migrations/
    20260620000001_step1_base.sql          -- STEP 1 DDL (existing)
    20260621000002_planned_session.sql     -- §3.2
    20260621000003_revision_supersession.sql -- §3.3
    20260621000004_calibration_gate.sql    -- §3.4
    20260621000005_soft_delete_source.sql  -- §3.5
    20260621000006_morning_brief.sql       -- §3.6
  seed-cron.sql                            -- pg_cron job definitions
  seed-rules.sql                           -- R1–R6 seed data for rule_definition
```

### 8.2 Migration execution order

1. Deploy to `athleteos-staging` and run acceptance tests.
2. Verify: `select tablename, rowsecurity from pg_tables where schemaname='public'` — all tables must have RLS enabled.
3. Verify: `select user_id, count(*) from public.config_version where effective_to is null group by user_id having count(*) > 1` — must return 0 rows.
4. Verify: `select user_id, local_date, calculation_version, count(*) from public.iri_history where superseded_at is null group by 1,2,3 having count(*) > 1` — must return 0 rows.
5. Deploy to `athleteos-prod` only after staging passes.

### 8.3 Rollback policy

Each migration is wrapped in a `begin / commit` transaction. If the transaction fails, no partial state is applied. Supabase CLI supports `supabase db reset` for development; prod rollbacks require a reverse migration script (maintain one per migration in `supabase/migrations/rollbacks/`).

### 8.4 Seed data

`seed-rules.sql` inserts `rule_definition` rows for R1–R6 with `user_id = NULL` (global rules). These are read-only to authenticated users per STEP 1 RLS policy.

```sql
insert into public.rule_definition
  (rule_key, version, enabled, condition_spec, action_template, impact,
   expected_component_delta, confidence_required)
values
  ('R1_protein_adherence', 1, true,
   '{"protein_adherence_7d_lt": 0.80}'::jsonb,
   'Añadir una porción de proteína en el almuerzo.',
   '{"health":1,"appearance":1,"strength":1,"running":0,"convenience":0}'::jsonb,
   '{"habits":4,"composition":1}'::jsonb,
   0.70),
  -- R2–R6 follow same pattern
  ...
;
```

---

## 9. Determinism Acceptance Suite

Tests MUST be automated and run in CI before any production deployment:

| # | Test | Assertion |
|---|---|---|
| D1 | Same snapshot + config + rule version | Byte-equivalent canonical IRI JSON |
| D2 | Input order shuffled | Identical output |
| D3 | Duplicate ingestion event | No second domain row; idempotency key blocks |
| D4 | Missing component value | Score = 50, confidence contribution = 0; not zero |
| D5 | All five tie-break sequences | Documented order produces stable single winner |
| D6 | Every derived number | Traces to input IDs and formula version in snapshot |
| D7 | Calibration mode | No R1–R5 action emitted; only R6 safety_notice or data-quality nudge |
| D8 | Confidence below threshold | Action suppressed entirely, not just label changed |
| D9 | Health veto active | Overrides floor rules; all non-health candidates rejected |
| D10 | Claude unavailable | Template narrative returned; canonical JSON unchanged |
| D11 | Season weights sum ≠ 1.000 | Calculation fails with `INVALID_SEASON_WEIGHTS`; no silent normalization |
| D12 | Revision supersession | Active revision = 1 per natural key at all times |
| D13 | `calibration_gate_completed_at` | Set exactly once; mode transitions are irreversible |

---

## 10. Architecture Acceptance Criteria

All criteria from STEP 1 §10 are inherited. Additions from STEP 4:

- `planned_session` predicates evaluate false when no row exists; no plan is inferred from other data.
- Corrected source records are superseded, not overwritten; audit chain is unbroken.
- `morning_brief` is always a stored artifact; stale reads include `is_stale = true` and `generated_at` of the prior artifact.
- No derived row has more than one active (non-superseded) revision per natural key.
- `calibration_gate_completed_at` is set once and never overwritten by the application layer.
- Weekly and monthly reports include `revision` and expose prior revisions for audit queries.

---

## 11. Remaining Human Decisions

### Required before production scoring/seeding (unchanged from STEP 1 §11)

1. Strength baseline: bench, squat, deadlift values.
2. Running baseline: 10K pace, 21K pace, weekly volume.
3. Real dates and protocol identifiers for eight anthropometric controls.

### Required before Sprint 0

4. Health Connect proof result on Víctor's Xiaomi device.
5. Strava scope: `activity:read` or `activity:read_all`.
6. Data-retention period for health data, food images, chat, operational logs.
7. Exact consent/privacy wording and deletion grace period.
8. Anthropic model choice and monthly cost ceiling. *(Provider = Anthropic; model tier TBD.)*

### Required before STEP 4 implementation begins

9. **MVP scope decision:** Confirm Option A (three core screens + support) as the first release target. Option B follows after daily-use validation.
10. **Nutrition target confidence on confirmation:** Does user-confirmed AI extraction become 0.90 or a different value?

### Can wait until dogfood

11. Morning Brief generation time and notification channel.
12. Threshold for pausing coaching after repeated injury signals.
13. Whether `MARATHON_BASE` / `MUSCLE_GAIN` config defaults are exposed before their seasons activate.
14. Analytics policy: which product events may be collected without health payloads.
15. Support/contact path for private beta.

None of these block schema migration or core scoring implementation.

---

## 12. Implementation Order (Option A — Recommended)

| Sprint | Focus | Exit gate |
|---|---|---|
| 0 | Supabase environments; run all six migrations; DDL acceptance tests; Strava OAuth spike; Health Connect device spike on Víctor's phone | Schema migrates cleanly; one user authenticates; integration go/no-go documented |
| 1 | Manual capture (weight, sleep, workout/rest, food photo + confirm, body composition, planned session); Config v1 seeding | Seven consecutive days can be logged without Strava or Xiaomi |
| 2 | Strava OAuth + webhook + ingestion worker + reconciliation + retry/dedup | Create/update/delete events are idempotent and recoverable |
| 3 | Calibration gate + IRI calculator (calibration + transition + goal); Decision Engine R1–R6; Priority Engine; golden test fixtures | Same inputs produce same output; no high-impact decision in calibration; D1–D13 pass |
| 4 | Morning Brief worker + API + screen; Weekly Review worker + API + screen; data-gap messaging | Each displayed claim traces to stored inputs |
| 5 | Claude chat gateway; safety rules; context builder; AI Coach screen | Claude cannot mutate config; declines diagnostic requests; outage uses template |
| 6 | Export/deletion; failure drills; dead-letter handling; observability; 7-day dogfood | All three screens usable daily with graceful degradation |

**Option B additions (post-validation):**

| Sprint | Focus |
|---|---|
| 7 | Full Dashboard: IRI trend chart, component grid, coverage card, date range |
| 8 | Monthly Review: monthly report worker, aggregation, screen |

---

*End of AthleteOS STEP 4 Technical Architecture Finalization.*
