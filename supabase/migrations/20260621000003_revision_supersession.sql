-- ============================================================================
-- AthleteOS — Migration 003: Revision / supersession on derived tables
-- ============================================================================
-- Resolves STEP 3 Blocker 2.
-- Adds revision + superseded_at to iri_history, priority, weekly_report,
-- monthly_report. Replaces unique constraints to include revision.
-- Partial unique index WHERE superseded_at IS NULL enforces at most one
-- active revision per natural key.
-- ============================================================================

begin;

-- ── iri_history ───────────────────────────────────────────────────────────────

alter table public.iri_history
  add column revision      integer not null default 1 check (revision > 0),
  add column superseded_at timestamptz;

create unique index iri_active_revision_idx
  on public.iri_history(user_id, local_date, calculation_version)
  where superseded_at is null;

create unique index iri_history_natural_key_idx
  on public.iri_history(user_id, local_date, calculation_version, revision);

-- ── priority ──────────────────────────────────────────────────────────────────

alter table public.priority
  add column revision           integer not null default 1 check (revision > 0),
  add column superseded_at      timestamptz,
  add column supersession_reason text;

create unique index priority_active_revision_idx
  on public.priority(user_id, week_start)
  where superseded_at is null;

create unique index priority_natural_key_idx
  on public.priority(user_id, week_start, revision);

-- ── weekly_report ─────────────────────────────────────────────────────────────

alter table public.weekly_report
  add column revision            integer not null default 1 check (revision > 0),
  add column superseded_at       timestamptz,
  add column supersession_reason text;

create unique index weekly_report_active_revision_idx
  on public.weekly_report(user_id, week_start)
  where superseded_at is null;

create unique index weekly_report_natural_key_idx
  on public.weekly_report(user_id, week_start, revision);

-- ── monthly_report ────────────────────────────────────────────────────────────

alter table public.monthly_report
  add column revision            integer not null default 1 check (revision > 0),
  add column superseded_at       timestamptz,
  add column supersession_reason text;

create unique index monthly_report_active_revision_idx
  on public.monthly_report(user_id, month_start)
  where superseded_at is null;

create unique index monthly_report_natural_key_idx
  on public.monthly_report(user_id, month_start, revision);

commit;
