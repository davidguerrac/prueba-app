-- ============================================================================
-- AthleteOS — Migration 005: Soft-delete / supersession on source tables
-- ============================================================================
-- Resolves STEP 3 Blocker 4.
-- Adds deleted_at + superseded_by to the five correctable source tables.
-- Rows are never physically deleted by user correction; they are soft-deleted
-- or chained. Hard deletes via account deletion cascade remain.
-- ============================================================================

begin;

-- ── measurement ───────────────────────────────────────────────────────────────

alter table public.measurement
  add column deleted_at    timestamptz,
  add column superseded_by uuid references public.measurement(id);

create index measurement_active_idx
  on public.measurement(user_id, metric_type, measured_at desc)
  where deleted_at is null;

-- ── sleep ────────────────────────────────────────────────────────────────────

alter table public.sleep
  add column deleted_at    timestamptz,
  add column superseded_by uuid references public.sleep(id);

create index sleep_active_idx
  on public.sleep(user_id, local_date desc)
  where deleted_at is null;

-- ── nutrition_log ─────────────────────────────────────────────────────────────

alter table public.nutrition_log
  add column deleted_at    timestamptz,
  add column superseded_by uuid references public.nutrition_log(id);

create index nutrition_active_idx
  on public.nutrition_log(user_id, local_date desc)
  where deleted_at is null;

-- ── workout_session ───────────────────────────────────────────────────────────

alter table public.workout_session
  add column deleted_at    timestamptz,
  add column superseded_by uuid references public.workout_session(id);

create index workout_session_active_idx
  on public.workout_session(user_id, local_date desc)
  where deleted_at is null;

-- ── workout_set ───────────────────────────────────────────────────────────────
-- Inherits soft-delete via session cascade.
-- Direct correction creates a new set row; old row is soft-deleted.

alter table public.workout_set
  add column deleted_at timestamptz;

commit;
