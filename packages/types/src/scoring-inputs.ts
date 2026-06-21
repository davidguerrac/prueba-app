import { z } from 'zod'

// ── Composition inputs ────────────────────────────────────────────────────────

export const CompositionInputsSchema = z.object({
  body_fat_pct: z.number().nullable(),
  lean_mass_kg: z.number().nullable(),
  weight_kg: z.number().nullable(),
  waist_cm: z.number().nullable(),
  // Baselines from config
  body_fat_baseline: z.number().nullable(),
  lean_mass_baseline: z.number().nullable(),
})
export type CompositionInputs = z.infer<typeof CompositionInputsSchema>

// ── Strength inputs ───────────────────────────────────────────────────────────

export const StrengthInputsSchema = z.object({
  bench_e1rm: z.number().nullable(),
  squat_e1rm: z.number().nullable(),
  deadlift_e1rm: z.number().nullable(),
  working_sets_trailing_7d: z.number().nullable(),
  // Baselines from config
  bench_baseline: z.number().nullable(),
  squat_baseline: z.number().nullable(),
  deadlift_baseline: z.number().nullable(),
  volume_floor_sets: z.number().nullable(),
  body_weight_kg: z.number().nullable(),
})
export type StrengthInputs = z.infer<typeof StrengthInputsSchema>

// ── Sleep & recovery inputs ───────────────────────────────────────────────────

export const SleepRecoveryInputsSchema = z.object({
  avg_sleep_min_7d: z.number().nullable(),
  avg_deep_pct_7d: z.number().nullable(),
  avg_rem_pct_7d: z.number().nullable(),
  avg_awakenings_7d: z.number().nullable(),
  resting_hr: z.number().nullable(),
  hrv: z.number().nullable(),
  sleep_confidence: z.number().nullable(),
})
export type SleepRecoveryInputs = z.infer<typeof SleepRecoveryInputsSchema>

// ── Cardio inputs ─────────────────────────────────────────────────────────────

export const CardioInputsSchema = z.object({
  weekly_km_trailing_4w: z.number().nullable(),
  long_run_km_trailing_4w: z.number().nullable(),
  avg_pace_sec_per_km: z.number().nullable(),
  // Baselines from config
  weekly_km_baseline: z.number().nullable(),
  long_run_km_baseline: z.number().nullable(),
  pace_10k_baseline_sec: z.number().nullable(),
})
export type CardioInputs = z.infer<typeof CardioInputsSchema>

// ── Habits inputs ─────────────────────────────────────────────────────────────

export const HabitsInputsSchema = z.object({
  protein_adherence_7d: z.number().nullable(),
  calorie_adherence_7d: z.number().nullable(),
  sleep_log_days_trailing_7d: z.number().int().nullable(),
  workout_log_days_trailing_7d: z.number().int().nullable(),
  weight_log_days_trailing_7d: z.number().int().nullable(),
  // Targets from config
  protein_target_g: z.number().nullable(),
  calorie_target_kcal: z.number().nullable(),
})
export type HabitsInputs = z.infer<typeof HabitsInputsSchema>

// ── Gate inputs ───────────────────────────────────────────────────────────────

export const GateInputsSchema = z.object({
  min_log_days_trailing_60d: z.number().int(),
  body_composition_records_trailing_60d: z.number().int(),
  running_weeks_with_data_trailing_12w: z.number().int(),
  sleep_nights_trailing_60d: z.number().int(),
})
export type GateInputs = z.infer<typeof GateInputsSchema>

export const GateResultSchema = z.object({
  passed: z.boolean(),
  shortfalls: z.array(z.string()),
})
export type GateResult = z.infer<typeof GateResultSchema>
