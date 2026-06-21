-- ============================================================================
-- AthleteOS — Migration 004: Calibration gate completion persistence
-- ============================================================================
-- Resolves STEP 3 Blocker 3.
-- Adds calibration_gate_completed_at to user_profile.
-- Set ONCE by the IRI scoring job; never overwritten.
--
-- Mode derivation (logic lives in packages/scoring, not SQL):
--   calibration_gate_completed_at IS NULL          → calibration
--   local_date < calibration_gate_completed_at + 14 → transition
--   otherwise                                       → goal
-- ============================================================================

begin;

alter table public.user_profile
  add column calibration_gate_completed_at timestamptz;

commit;
