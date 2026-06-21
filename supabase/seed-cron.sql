-- ============================================================================
-- AthleteOS — pg_cron Job Definitions
-- ============================================================================
-- Run once per environment AFTER:
--   1. Migrations have been applied
--   2. Vault secrets have been set:
--        worker_invocation_secret  (shared bearer token for pg_net → functions)
--
-- Replace <PROJECT_REF> with the actual Supabase project reference.
-- All times are UTC. User timezone is America/Lima (UTC-5).
-- Adjust schedules so workers run before 06:00 Lima time (= 11:00 UTC).
-- ============================================================================

-- Template pattern used below:
--   select cron.schedule(name, expression, command);
--   The command calls net.http_post() which invokes the Edge Function.
--   The Authorization header uses the worker_invocation_secret from Vault.

-- Helper: build the standard invocation headers JSON
-- (inline because pg_cron commands are plain SQL strings)

-- ── Drain ingestion queue — every 2 minutes ───────────────────────────────────
select cron.schedule(
  'drain-ingestion',
  '*/2 * * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-drain-ingestion',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Score IRI — daily 10:30 UTC (05:30 Lima) ─────────────────────────────────
select cron.schedule(
  'score-iri',
  '30 10 * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-score-iri',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Materialize Morning Brief — daily 11:00 UTC (06:00 Lima) ─────────────────
select cron.schedule(
  'morning-brief',
  '0 11 * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-morning-brief',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Weekly Report — Monday 11:15 UTC (06:15 Lima) ────────────────────────────
select cron.schedule(
  'weekly-report',
  '15 11 * * 1',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-weekly-report',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Monthly Report — 1st of month 11:30 UTC (06:30 Lima) ─────────────────────
select cron.schedule(
  'monthly-report',
  '30 11 1 * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-monthly-report',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Performance memory — Monday 12:00 UTC (07:00 Lima) ────────────────────────
select cron.schedule(
  'performance-memory',
  '0 12 * * 1',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-performance-memory',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Retention enforcement — daily 07:30 UTC (02:30 Lima) ─────────────────────
select cron.schedule(
  'retention',
  '30 7 * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-retention',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Freshness audit — daily 09:45 UTC (04:45 Lima) ────────────────────────────
select cron.schedule(
  'freshness-audit',
  '45 9 * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-freshness-audit',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);

-- ── Strava reconcile — daily 08:15 UTC (03:15 Lima) ──────────────────────────
select cron.schedule(
  'strava-reconcile',
  '15 8 * * *',
  $$
  select net.http_post(
    url     := 'https://<PROJECT_REF>.supabase.co/functions/v1/worker-strava-reconcile',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'worker_invocation_secret'
      ),
      'Content-Type', 'application/json'
    ),
    body    := jsonb_build_object('triggered_by', 'pg_cron', 'scheduled_at', now()::text)
  )
  $$
);
