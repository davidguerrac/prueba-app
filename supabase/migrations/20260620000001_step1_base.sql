-- ============================================================================
-- AthleteOS — Migration 001: Base Schema (STEP 1 DDL)
-- ============================================================================
-- This is the canonical base schema. All subsequent migrations ADD to this.
-- ============================================================================

begin;

-- ── Extensions ────────────────────────────────────────────────────────────────

create extension if not exists "pgcrypto";
create extension if not exists "pg_cron";
create extension if not exists "pg_net";

-- ── Custom types ──────────────────────────────────────────────────────────────

do $$ begin
  create type public.iri_mode as enum ('calibration', 'transition', 'goal');
exception when duplicate_object then null; end $$;

-- ── user_profile ──────────────────────────────────────────────────────────────

create table if not exists public.user_profile (
  id                      uuid primary key references auth.users(id) on delete cascade,
  display_name            text,
  birthdate               date,
  sex                     text check (sex in ('male', 'female', 'other')),
  height_cm               numeric(5,1),
  timezone                text not null default 'America/Lima',
  locale                  text not null default 'es-PE',
  calibration_started_at  timestamptz,
  onboarding_completed_at timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

alter table public.user_profile enable row level security;

create policy user_profile_select_own on public.user_profile
  for select to authenticated using ((select auth.uid()) = id);
create policy user_profile_update_own on public.user_profile
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- ── user_consent ──────────────────────────────────────────────────────────────

create table if not exists public.user_consent (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.user_profile(id) on delete cascade,
  consent_type   text not null,
  policy_version text not null,
  granted        boolean not null,
  granted_at     timestamptz not null default now(),
  ip_hash        text,
  user_agent     text
);

alter table public.user_consent enable row level security;

create policy user_consent_select_own on public.user_consent
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_consent_insert_own on public.user_consent
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── config_version ────────────────────────────────────────────────────────────

create table if not exists public.config_version (
  id                          uuid primary key default gen_random_uuid(),
  user_id                     uuid not null references public.user_profile(id) on delete cascade,
  version_number              integer not null,
  effective_from              date not null,
  effective_to                date,
  -- Season
  season_name                 text,
  weight_composition          numeric(4,3) not null default 0.20,
  weight_strength             numeric(4,3) not null default 0.25,
  weight_sleep_recovery       numeric(4,3) not null default 0.20,
  weight_cardio               numeric(4,3) not null default 0.20,
  weight_habits               numeric(4,3) not null default 0.15,
  -- Body targets
  body_fat_target_pct         numeric(5,2),
  lean_mass_target_kg         numeric(6,2),
  -- Strength baselines
  bench_baseline_kg           numeric(6,2),
  squat_baseline_kg           numeric(6,2),
  deadlift_baseline_kg        numeric(6,2),
  volume_floor_sets           integer,
  -- Running baselines
  running_weekly_km_baseline  numeric(6,1),
  running_long_run_km_baseline numeric(6,1),
  running_pace_10k_sec        integer,
  running_pace_21k_sec        integer,
  -- Nutrition targets
  calorie_target_kcal         integer,
  protein_target_g            integer,
  carb_target_g               integer,
  fat_target_g                integer,
  nutritionist_authorized     boolean not null default false,
  -- Metadata
  superseded_reason           text,
  created_at                  timestamptz not null default now(),
  constraint config_weight_sum check (
    abs(weight_composition + weight_strength + weight_sleep_recovery
        + weight_cardio + weight_habits - 1.000) < 0.001
  ),
  constraint config_version_unique unique (user_id, version_number)
);

create unique index config_active_idx
  on public.config_version(user_id)
  where effective_to is null;

alter table public.config_version enable row level security;

create policy config_version_select_own on public.config_version
  for select to authenticated using ((select auth.uid()) = user_id);
create policy config_version_insert_own on public.config_version
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy config_version_update_own on public.config_version
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── measurement ───────────────────────────────────────────────────────────────

create table if not exists public.measurement (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  metric_type  text not null,
  value        numeric(10,4) not null,
  unit         text not null,
  measured_at  timestamptz not null,
  source       text not null default 'user_manual',
  confidence   numeric(4,3) not null default 0.95 check (confidence between 0 and 1),
  external_id  text,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  constraint measurement_dedup unique (user_id, metric_type, measured_at, source)
);

create index measurement_user_type_idx
  on public.measurement(user_id, metric_type, measured_at desc);

alter table public.measurement enable row level security;

create policy measurement_select_own on public.measurement
  for select to authenticated using ((select auth.uid()) = user_id);
create policy measurement_insert_own on public.measurement
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── body_composition ─────────────────────────────────────────────────────────

create table if not exists public.body_composition (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.user_profile(id) on delete cascade,
  measured_at      timestamptz not null,
  protocol         text not null,
  body_fat_pct     numeric(5,2),
  lean_mass_kg     numeric(6,2),
  fat_mass_kg      numeric(6,2),
  weight_kg        numeric(6,2),
  waist_cm         numeric(5,1),
  hip_cm           numeric(5,1),
  neck_cm          numeric(5,1),
  source           text not null default 'user_manual',
  confidence       numeric(4,3) not null default 0.90 check (confidence between 0 and 1),
  external_id      text,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);

create index body_composition_user_idx
  on public.body_composition(user_id, measured_at desc);

alter table public.body_composition enable row level security;

create policy body_composition_select_own on public.body_composition
  for select to authenticated using ((select auth.uid()) = user_id);
create policy body_composition_insert_own on public.body_composition
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── sleep ────────────────────────────────────────────────────────────────────

create table if not exists public.sleep (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  local_date   date not null,
  total_min    integer not null check (total_min > 0),
  rem_min      integer,
  deep_min     integer,
  light_min    integer,
  awakenings   integer,
  resting_hr   integer,
  hrv          numeric(6,2),
  source       text not null default 'user_manual',
  confidence   numeric(4,3) not null default 0.80 check (confidence between 0 and 1),
  external_id  text,
  measured_at  timestamptz not null,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index sleep_user_date_idx
  on public.sleep(user_id, local_date desc);

alter table public.sleep enable row level security;

create policy sleep_select_own on public.sleep
  for select to authenticated using ((select auth.uid()) = user_id);
create policy sleep_insert_own on public.sleep
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── nutrition_log ─────────────────────────────────────────────────────────────

create table if not exists public.nutrition_log (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.user_profile(id) on delete cascade,
  local_date      date not null,
  meal            text check (meal in ('breakfast','lunch','dinner','snack')),
  kcal            numeric(7,1),
  protein_g       numeric(6,1),
  carbs_g         numeric(6,1),
  fat_g           numeric(6,1),
  fiber_g         numeric(6,1),
  source          text not null default 'user_manual',
  confidence      numeric(4,3) not null default 0.70 check (confidence between 0 and 1),
  user_confirmed  boolean not null default false,
  ai_extraction   jsonb,
  asset_id        uuid,
  external_id     text,
  measured_at     timestamptz not null,
  created_at      timestamptz not null default now()
);

create index nutrition_user_date_idx
  on public.nutrition_log(user_id, local_date desc);

alter table public.nutrition_log enable row level security;

create policy nutrition_log_select_own on public.nutrition_log
  for select to authenticated using ((select auth.uid()) = user_id);
create policy nutrition_log_insert_own on public.nutrition_log
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy nutrition_log_update_own on public.nutrition_log
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── workout_session ───────────────────────────────────────────────────────────

create table if not exists public.workout_session (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.user_profile(id) on delete cascade,
  local_date    date not null,
  is_rest_day   boolean not null default false,
  session_type  text check (session_type in ('strength','running','other')),
  started_at    timestamptz,
  ended_at      timestamptz,
  duration_min  integer generated always as (
    case when started_at is not null and ended_at is not null
    then extract(epoch from (ended_at - started_at))::integer / 60
    else null end
  ) stored,
  source        text not null default 'user_manual',
  external_id   text,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  constraint workout_rest_day_check check (not is_rest_day or session_type is null)
);

create index workout_session_user_date_idx
  on public.workout_session(user_id, local_date desc);

alter table public.workout_session enable row level security;

create policy workout_session_select_own on public.workout_session
  for select to authenticated using ((select auth.uid()) = user_id);
create policy workout_session_insert_own on public.workout_session
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy workout_session_update_own on public.workout_session
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── workout_set ───────────────────────────────────────────────────────────────

create table if not exists public.workout_set (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references public.workout_session(id) on delete cascade,
  user_id       uuid not null references public.user_profile(id) on delete cascade,
  exercise_key  text not null,
  set_no        integer not null check (set_no > 0),
  reps          integer not null check (reps > 0),
  weight_kg     numeric(6,2) not null check (weight_kg >= 0),
  rpe           numeric(3,1) check (rpe between 1 and 10),
  e1rm          numeric(7,2) generated always as (
    weight_kg * (1 + reps::numeric / 30)
  ) stored,
  created_at    timestamptz not null default now(),
  constraint workout_set_unique unique (session_id, exercise_key, set_no)
);

create index workout_set_session_idx
  on public.workout_set(session_id);
create index workout_set_user_exercise_idx
  on public.workout_set(user_id, exercise_key, created_at desc);

alter table public.workout_set enable row level security;

create policy workout_set_select_own on public.workout_set
  for select to authenticated using ((select auth.uid()) = user_id);
create policy workout_set_insert_own on public.workout_set
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── running_session ───────────────────────────────────────────────────────────

create table if not exists public.running_session (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.user_profile(id) on delete cascade,
  local_date      date not null,
  distance_km     numeric(8,3) not null check (distance_km > 0),
  duration_s      integer not null check (duration_s > 0),
  avg_pace_sec_km integer generated always as (
    (duration_s::numeric / distance_km)::integer
  ) stored,
  avg_hr          integer,
  max_hr          integer,
  elevation_m     integer,
  source          text not null default 'strava',
  external_id     text,
  raw_summary     jsonb,
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  constraint running_session_dedup unique (user_id, source, external_id)
);

create index running_session_user_date_idx
  on public.running_session(user_id, local_date desc)
  where deleted_at is null;

alter table public.running_session enable row level security;

create policy running_session_select_own on public.running_session
  for select to authenticated using ((select auth.uid()) = user_id);
create policy running_session_insert_own on public.running_session
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy running_session_update_own on public.running_session
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── injury_illness ────────────────────────────────────────────────────────────

create table if not exists public.injury_illness (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  started_at   date not null,
  resolved_at  date,
  type         text not null check (type in ('injury','illness','other')),
  body_part    text,
  severity     text check (severity in ('mild','moderate','severe')),
  notes        text,
  created_at   timestamptz not null default now()
);

alter table public.injury_illness enable row level security;

create policy injury_illness_select_own on public.injury_illness
  for select to authenticated using ((select auth.uid()) = user_id);
create policy injury_illness_insert_own on public.injury_illness
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy injury_illness_update_own on public.injury_illness
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── life_event ────────────────────────────────────────────────────────────────

create table if not exists public.life_event (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  event_date   date not null,
  event_type   text not null,
  notes        text,
  created_at   timestamptz not null default now()
);

alter table public.life_event enable row level security;

create policy life_event_select_own on public.life_event
  for select to authenticated using ((select auth.uid()) = user_id);
create policy life_event_insert_own on public.life_event
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── storage_asset ─────────────────────────────────────────────────────────────

create table if not exists public.storage_asset (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  bucket       text not null default 'athleteos-private',
  path         text not null,
  purpose      text not null check (purpose in ('food-photos','body-assets')),
  mime_type    text,
  size_bytes   bigint,
  expires_at   timestamptz,
  created_at   timestamptz not null default now()
);

alter table public.storage_asset enable row level security;

create policy storage_asset_select_own on public.storage_asset
  for select to authenticated using ((select auth.uid()) = user_id);
create policy storage_asset_insert_own on public.storage_asset
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── integration_connection ────────────────────────────────────────────────────

create table if not exists public.integration_connection (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  provider     text not null check (provider in ('strava','health_connect','xiaomi_export')),
  status       text not null default 'pending' check (status in ('pending','connected','degraded','revoked','error')),
  secret_ref   text,
  scope        text,
  cursor       jsonb not null default '{}'::jsonb,
  connected_at timestamptz,
  last_sync_at timestamptz,
  error_detail text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint integration_connection_unique unique (user_id, provider)
);

alter table public.integration_connection enable row level security;

create policy integration_connection_select_own on public.integration_connection
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── ingestion_event ───────────────────────────────────────────────────────────

create table if not exists public.ingestion_event (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.user_profile(id) on delete cascade,
  provider          text not null,
  external_event_id text not null,
  event_type        text not null,
  payload           jsonb not null default '{}'::jsonb,
  status            text not null default 'pending' check (status in ('pending','processing','succeeded','failed','dead_letter')),
  attempt_count     integer not null default 0,
  available_at      timestamptz not null default now(),
  error_detail      text,
  processed_at      timestamptz,
  created_at        timestamptz not null default now(),
  constraint ingestion_event_dedup unique (provider, external_event_id)
);

create index ingestion_event_pending_idx
  on public.ingestion_event(available_at)
  where status in ('pending', 'failed');

-- No RLS — written by service-role workers only

-- ── job_run ───────────────────────────────────────────────────────────────────

create table if not exists public.job_run (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.user_profile(id) on delete cascade,
  job_name          text not null,
  idempotency_key   text not null,
  status            text not null default 'pending' check (status in ('pending','processing','succeeded','failed','dead_letter')),
  attempt_count     integer not null default 0,
  scheduled_for     timestamptz not null default now(),
  started_at        timestamptz,
  completed_at      timestamptz,
  error_detail      text,
  metadata          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  constraint job_run_idempotency unique (idempotency_key)
);

create index job_run_pending_idx
  on public.job_run(scheduled_for)
  where status = 'pending';

-- No RLS — written by service-role workers only

-- ── rule_definition ───────────────────────────────────────────────────────────

create table if not exists public.rule_definition (
  id                        uuid primary key default gen_random_uuid(),
  rule_key                  text not null,
  version                   integer not null default 1,
  enabled                   boolean not null default true,
  condition_spec            jsonb not null,
  action_template           text not null,
  impact                    jsonb not null,
  expected_component_delta  jsonb not null default '{}'::jsonb,
  confidence_required       numeric(4,3) not null default 0.70 check (confidence_required between 0 and 1),
  created_at                timestamptz not null default now(),
  constraint rule_definition_unique unique (rule_key, version)
);

alter table public.rule_definition enable row level security;

create policy rule_definition_select on public.rule_definition
  for select to authenticated using (true);

-- ── iri_history ───────────────────────────────────────────────────────────────

create table if not exists public.iri_history (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.user_profile(id) on delete cascade,
  local_date          date not null,
  calculation_version text not null,
  iri_value           numeric(6,3) not null,
  iri_confidence      numeric(4,3) not null,
  publish_numeric     boolean not null default false,
  iri_mode            public.iri_mode not null,
  calibration_day     integer,
  gate_shortfalls     jsonb not null default '[]'::jsonb,
  components          jsonb not null,
  season_weights      jsonb not null,
  inputs_snapshot     jsonb not null,
  config_version_id   uuid not null references public.config_version(id),
  calculated_at       timestamptz not null default now()
);

create index iri_history_user_date_idx_base
  on public.iri_history(user_id, local_date desc);

alter table public.iri_history enable row level security;

create policy iri_history_select_own on public.iri_history
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── priority ──────────────────────────────────────────────────────────────────

create table if not exists public.priority (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.user_profile(id) on delete cascade,
  week_start        date not null,
  component         public.iri_mode,
  priority_text     text not null,
  evidence_ids      uuid[] not null default '{}',
  rationale         text,
  weekly_report_id  uuid,
  created_at        timestamptz not null default now()
);

alter table public.priority enable row level security;

create policy priority_select_own on public.priority
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── decision_log ──────────────────────────────────────────────────────────────

create table if not exists public.decision_log (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null references public.user_profile(id) on delete cascade,
  local_date                date not null,
  rule_definition_id        uuid references public.rule_definition(id),
  rule_key                  text not null,
  action_text               text not null,
  selected                  boolean not null default false,
  rejection_reason          text,
  action_score              numeric(8,3),
  high_impact               boolean not null default false,
  confidence_at_evaluation  numeric(4,3),
  inputs_snapshot           jsonb not null default '{}'::jsonb,
  user_response             boolean,
  user_responded_at         timestamptz,
  created_at                timestamptz not null default now()
);

create index decision_log_user_date_idx
  on public.decision_log(user_id, local_date desc);

alter table public.decision_log enable row level security;

create policy decision_log_select_own on public.decision_log
  for select to authenticated using ((select auth.uid()) = user_id);
create policy decision_log_update_own on public.decision_log
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── performance_memory ────────────────────────────────────────────────────────

create table if not exists public.performance_memory (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.user_profile(id) on delete cascade,
  finding_type    text not null,
  finding_text    text not null,
  component       text,
  evidence_ids    uuid[] not null default '{}',
  confidence      numeric(4,3),
  valid_from      date not null,
  valid_to        date,
  created_at      timestamptz not null default now()
);

alter table public.performance_memory enable row level security;

create policy performance_memory_select_own on public.performance_memory
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── weekly_report ─────────────────────────────────────────────────────────────

create table if not exists public.weekly_report (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.user_profile(id) on delete cascade,
  week_start          date not null,
  calculation_version text not null,
  config_version_id   uuid not null references public.config_version(id),
  summary             jsonb not null,
  narrative           text,
  confidence          numeric(4,3),
  generated_at        timestamptz not null default now()
);

alter table public.weekly_report enable row level security;

create policy weekly_report_select_own on public.weekly_report
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── monthly_report ────────────────────────────────────────────────────────────

create table if not exists public.monthly_report (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.user_profile(id) on delete cascade,
  month_start         date not null,
  calculation_version text not null,
  config_version_id   uuid not null references public.config_version(id),
  summary             jsonb not null,
  narrative           text,
  confidence          numeric(4,3),
  generated_at        timestamptz not null default now()
);

alter table public.monthly_report enable row level security;

create policy monthly_report_select_own on public.monthly_report
  for select to authenticated using ((select auth.uid()) = user_id);

-- ── chat_thread ───────────────────────────────────────────────────────────────

create table if not exists public.chat_thread (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profile(id) on delete cascade,
  title        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.chat_thread enable row level security;

create policy chat_thread_select_own on public.chat_thread
  for select to authenticated using ((select auth.uid()) = user_id);
create policy chat_thread_insert_own on public.chat_thread
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy chat_thread_update_own on public.chat_thread
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── chat_message ──────────────────────────────────────────────────────────────

create table if not exists public.chat_message (
  id            uuid primary key default gen_random_uuid(),
  thread_id     uuid not null references public.chat_thread(id) on delete cascade,
  user_id       uuid not null references public.user_profile(id) on delete cascade,
  role          text not null check (role in ('user','assistant')),
  content       text not null,
  context_refs  jsonb not null default '{}'::jsonb,
  evidence_refs jsonb not null default '[]'::jsonb,
  safety_flags  jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now()
);

create index chat_message_thread_idx
  on public.chat_message(thread_id, created_at);

alter table public.chat_message enable row level security;

create policy chat_message_select_own on public.chat_message
  for select to authenticated using ((select auth.uid()) = user_id);
create policy chat_message_insert_own on public.chat_message
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ── handle_new_user trigger ────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.user_profile (id, display_name, created_at, updated_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    now(),
    now()
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

commit;
