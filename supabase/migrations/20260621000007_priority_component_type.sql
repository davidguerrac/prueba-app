-- ============================================================================
-- AthleteOS — Migration 007: Fix priority.component column type
-- ============================================================================
-- Bug: priority.component was typed as public.iri_mode (calibration|transition|goal)
-- but the column stores IRI scoring components (composition|strength|etc).
-- This migration introduces the correct enum and migrates the column.
-- ============================================================================

begin;

-- Create the correct enum for IRI scoring components
do $$ begin
  create type public.iri_component as enum (
    'composition',
    'strength',
    'sleep_recovery',
    'cardio',
    'habits'
  );
exception when duplicate_object then null; end $$;

-- Migrate the column: cast via text (no existing rows, but safe for future)
alter table public.priority
  alter column component type public.iri_component
  using component::text::public.iri_component;

commit;
