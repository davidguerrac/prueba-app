-- ============================================================================
-- AthleteOS — Migration 006: morning_brief materialized read model
-- ============================================================================
-- Resolves STEP 3 Blocker 5.
-- Persists Morning Brief as a stored artifact so:
--   (a) stale-brief UX shows prior artifact with is_stale=true
--   (b) late-data regeneration updates a target row (increments revision)
--   (c) mobile loads read a single row instead of re-aggregating tables
-- ============================================================================

begin;

create table public.morning_brief (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.user_profile(id) on delete cascade,
  local_date           date not null,
  revision             integer not null default 1 check (revision > 0),
  superseded_at        timestamptz,

  -- IRI snapshot
  iri_value            numeric(6,3),
  iri_delta            numeric(6,3),
  iri_mode             public.iri_mode not null,
  iri_confidence       numeric(4,3),
  publish_numeric      boolean not null default false,
  calibration_day      integer,
  gate_shortfalls      jsonb not null default '[]'::jsonb,

  -- Sleep
  sleep_total_min      integer,
  sleep_status         text,
  sleep_confidence     numeric(4,3),
  sleep_source         text,

  -- Energy
  energy_estimate      numeric(5,1),
  energy_label         text,

  -- Priority & decision
  priority_id          uuid references public.priority(id),
  priority_text        text,
  decision_id          uuid references public.decision_log(id),
  decision_text        text,
  decision_high_impact boolean,

  -- Risk codes
  risk_codes           text[] not null default '{}',

  -- Source freshness timestamps
  source_freshness     jsonb not null default '{}'::jsonb,

  -- Metadata
  calculation_version  text not null,
  config_version_id    uuid not null references public.config_version(id),
  generated_at         timestamptz not null default now(),
  is_stale             boolean not null default false,

  constraint morning_brief_natural_key unique (user_id, local_date, revision)
);

-- At most one active (non-superseded) revision per (user, date).
create unique index morning_brief_active_idx
  on public.morning_brief(user_id, local_date)
  where superseded_at is null;

create index morning_brief_user_date_idx
  on public.morning_brief(user_id, local_date desc);

alter table public.morning_brief enable row level security;

create policy morning_brief_select_own on public.morning_brief
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── Dead-letter pg_notify trigger ─────────────────────────────────────────────

create or replace function public.notify_dead_letter()
returns trigger language plpgsql security definer
as $$
begin
  if new.status = 'dead_letter' then
    perform pg_notify(
      'dead_letter_alert',
      json_build_object(
        'job_id',      new.id,
        'job_name',    new.job_name,
        'user_id',     new.user_id,
        'error_detail', new.error_detail
      )::text
    );
  end if;
  return new;
end;
$$;

create trigger job_run_dead_letter_notify
  after update on public.job_run
  for each row
  when (new.status = 'dead_letter' and old.status != 'dead_letter')
  execute function public.notify_dead_letter();

commit;
