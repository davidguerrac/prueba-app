import { z } from 'zod'

// ── Enums ────────────────────────────────────────────────────────────────────

export const IriModeSchema = z.enum(['calibration', 'transition', 'goal'])
export type IriMode = z.infer<typeof IriModeSchema>

export const ConfidenceTierSchema = z.enum(['low', 'medium', 'high'])
export type ConfidenceTier = z.infer<typeof ConfidenceTierSchema>

export const IriComponentSchema = z.enum([
  'composition',
  'strength',
  'sleep_recovery',
  'cardio',
  'habits',
])
export type IriComponent = z.infer<typeof IriComponentSchema>

// ── Component result ─────────────────────────────────────────────────────────

export const ComponentResultSchema = z.object({
  component: IriComponentSchema,
  score: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  inputs_used: z.array(z.string()),
  missing_inputs: z.array(z.string()),
})
export type ComponentResult = z.infer<typeof ComponentResultSchema>

// ── IRI result ───────────────────────────────────────────────────────────────

export const IriResultSchema = z.object({
  value: z.number().min(0).max(100),
  delta: z.number().nullable(),
  mode: IriModeSchema,
  confidence: z.number().min(0).max(1),
  confidence_tier: ConfidenceTierSchema,
  publish_numeric: z.boolean(),
  calibration_day: z.number().int().positive().nullable(),
  gate_shortfalls: z.array(z.string()),
  components: z.array(ComponentResultSchema),
  calculation_version: z.string(),
})
export type IriResult = z.infer<typeof IriResultSchema>

// ── Season weights ───────────────────────────────────────────────────────────

export const SeasonWeightsSchema = z.object({
  composition: z.number().min(0).max(1),
  strength: z.number().min(0).max(1),
  sleep_recovery: z.number().min(0).max(1),
  cardio: z.number().min(0).max(1),
  habits: z.number().min(0).max(1),
}).refine(
  (w) => {
    const sum = w.composition + w.strength + w.sleep_recovery + w.cardio + w.habits
    return Math.abs(sum - 1.0) < 0.001
  },
  { message: 'INVALID_SEASON_WEIGHTS: weights must sum to 1.000' },
)
export type SeasonWeights = z.infer<typeof SeasonWeightsSchema>

// ── Confidence tier helper ────────────────────────────────────────────────────

export function toConfidenceTier(confidence: number): ConfidenceTier {
  if (confidence >= 0.80) return 'high'
  if (confidence >= 0.60) return 'medium'
  return 'low'
}
