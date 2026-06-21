import { z } from 'zod'
import { IriComponentSchema } from './iri.js'

// ── Rule definition ───────────────────────────────────────────────────────────

export const RuleDefinitionSchema = z.object({
  id: z.string().uuid(),
  rule_key: z.string(),
  version: z.number().int().positive(),
  enabled: z.boolean(),
  condition_spec: z.record(z.unknown()),
  action_template: z.string(),
  impact: z.object({
    health: z.number().int().min(0).max(3),
    appearance: z.number().int().min(0).max(3),
    strength: z.number().int().min(0).max(3),
    running: z.number().int().min(0).max(3),
    convenience: z.number().int().min(0).max(3),
  }),
  expected_component_delta: z.record(IriComponentSchema, z.number()),
  confidence_required: z.number().min(0).max(1),
})
export type RuleDefinition = z.infer<typeof RuleDefinitionSchema>

// ── Metric snapshot (input to Decision Engine) ────────────────────────────────

export const MetricSnapshotSchema = z.object({
  user_id: z.string().uuid(),
  local_date: z.string(),
  iri_value: z.number().nullable(),
  iri_mode: z.enum(['calibration', 'transition', 'goal']),
  iri_confidence: z.number().nullable(),
  protein_adherence_7d: z.number().nullable(),
  calorie_adherence_7d: z.number().nullable(),
  sleep_avg_min_7d: z.number().nullable(),
  sleep_deep_pct_7d: z.number().nullable(),
  weekly_km_4w: z.number().nullable(),
  working_sets_7d: z.number().nullable(),
  active_risk_codes: z.array(z.string()),
  health_veto_active: z.boolean(),
})
export type MetricSnapshot = z.infer<typeof MetricSnapshotSchema>

// ── Decision result ───────────────────────────────────────────────────────────

export const DecisionCandidateSchema = z.object({
  rule_id: z.string().uuid(),
  rule_key: z.string(),
  action_text: z.string(),
  selected: z.boolean(),
  rejection_reason: z.string().nullable(),
  action_score: z.number(),
  high_impact: z.boolean(),
  confidence_at_evaluation: z.number(),
})
export type DecisionCandidate = z.infer<typeof DecisionCandidateSchema>

export const DecisionEngineResultSchema = z.object({
  selected: DecisionCandidateSchema.nullable(),
  candidates: z.array(DecisionCandidateSchema),
  suppressed_by_calibration: z.boolean(),
  suppressed_by_health_veto: z.boolean(),
  fallback_used: z.boolean(),
})
export type DecisionEngineResult = z.infer<typeof DecisionEngineResultSchema>

// ── Priority result ───────────────────────────────────────────────────────────

export const PriorityResultSchema = z.object({
  component: IriComponentSchema,
  priority_text: z.string(),
  evidence_ids: z.array(z.string().uuid()),
  rationale: z.string(),
})
export type PriorityResult = z.infer<typeof PriorityResultSchema>
