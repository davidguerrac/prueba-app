-- ============================================================================
-- AthleteOS — Migration 002: planned_session table
-- ============================================================================
-- Resolves STEP 3 Blocker 1: R3/R4 predicates evaluate false until at least
-- one row exists. No other table changes required.
-- ============================================================================

begin;

create table public.planned_session (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.user_profile(id) on delete cascade,
  local_date           date not null,
  type                 text not null check (type in ('running','strength','other')),
  planned_distance_km  numeric(8,3) check (planned_distance_km > 0),
  planned_working_sets integer check (planned_working_sets > 0),
  source               text not null default 'user_manual',
  confidence           numeric(4,3) not null default 0.95 check (confidence between 0 and 1),
  created_at           timestamptz not null default now(),
  cancelled_at         timestamptz,
  -- Running sessions must have a distance (working sets don't apply)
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
