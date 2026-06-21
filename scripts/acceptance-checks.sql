-- ============================================================================
-- AthleteOS — Schema Acceptance Checks
-- ============================================================================
-- Run after every migration deployment (staging and prod).
-- Each query MUST return 0 rows. Non-zero rows = constraint violation = CI fail.
--
-- Usage:
--   psql $DATABASE_URL -f scripts/acceptance-checks.sql
--
-- The CI script wraps each check and exits non-zero if any returns rows.
-- ============================================================================

-- ── Check 1: RLS enabled on all public tables ─────────────────────────────────
\echo 'Check 1: All public tables have RLS enabled'
select tablename
from pg_tables
where schemaname = 'public'
  and rowsecurity = false
  and tablename not in (
    -- Tables written by service-role only (workers, ingestion) — RLS not required
    'ingestion_event', 'job_run'
  );
-- EXPECTED: 0 rows

-- ── Check 2: No more than one active config_version per user ──────────────────
\echo 'Check 2: At most one active config_version per user'
select user_id, count(*) as active_count
from public.config_version
where effective_to is null
group by user_id
having count(*) > 1;
-- EXPECTED: 0 rows

-- ── Check 3: No more than one active iri_history revision per natural key ─────
\echo 'Check 3: At most one active iri_history revision per (user, date, version)'
select user_id, local_date, calculation_version, count(*) as active_count
from public.iri_history
where superseded_at is null
group by user_id, local_date, calculation_version
having count(*) > 1;
-- EXPECTED: 0 rows

-- ── Check 4: No more than one active morning_brief per (user, date) ───────────
\echo 'Check 4: At most one active morning_brief per (user, date)'
select user_id, local_date, count(*) as active_count
from public.morning_brief
where superseded_at is null
group by user_id, local_date
having count(*) > 1;
-- EXPECTED: 0 rows

-- ── Check 5: No more than one active priority per (user, week) ────────────────
\echo 'Check 5: At most one active priority per (user, week_start)'
select user_id, week_start, count(*) as active_count
from public.priority
where superseded_at is null
group by user_id, week_start
having count(*) > 1;
-- EXPECTED: 0 rows

-- ── Check 6: No more than one active weekly_report per (user, week) ───────────
\echo 'Check 6: At most one active weekly_report per (user, week_start)'
select user_id, week_start, count(*) as active_count
from public.weekly_report
where superseded_at is null
group by user_id, week_start
having count(*) > 1;
-- EXPECTED: 0 rows

-- ── Check 7: iri_history revision values are positive integers ────────────────
\echo 'Check 7: iri_history revision values are all positive'
select id, revision
from public.iri_history
where revision < 1;
-- EXPECTED: 0 rows

-- ── Check 8: morning_brief revision values are positive integers ──────────────
\echo 'Check 8: morning_brief revision values are all positive'
select id, revision
from public.morning_brief
where revision < 1;
-- EXPECTED: 0 rows

-- ── Check 9: IRI confidence within [0, 1] ────────────────────────────────────
\echo 'Check 9: IRI confidence values within [0, 1]'
select id, iri_confidence
from public.iri_history
where iri_confidence < 0 or iri_confidence > 1;
-- EXPECTED: 0 rows

-- ── Check 10: Season weights sum to 1.000 (±0.001) ───────────────────────────
\echo 'Check 10: Config version season weights sum to 1.000'
select id, user_id,
  round(weight_composition + weight_strength + weight_sleep_recovery
        + weight_cardio + weight_habits, 3) as weight_sum
from public.config_version
where abs(weight_composition + weight_strength + weight_sleep_recovery
          + weight_cardio + weight_habits - 1.000) >= 0.001;
-- EXPECTED: 0 rows

\echo 'All acceptance checks complete.'
