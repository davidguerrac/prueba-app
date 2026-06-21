import { z } from 'zod'
import { IriModeSchema, ConfidenceTierSchema } from './iri.js'

// ── Error envelope ────────────────────────────────────────────────────────────

export const ApiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    request_id: z.string().uuid(),
    details: z.unknown().optional(),
  }),
})
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>

// ── Morning Brief response ─────────────────────────────────────────────────────

export const MorningBriefResponseSchema = z.object({
  local_date: z.string(),
  revision: z.number().int().positive(),
  iri: z.object({
    value: z.number().nullable(),
    delta: z.number().nullable(),
    mode: IriModeSchema,
    confidence: z.number(),
    confidence_tier: ConfidenceTierSchema,
    publish_numeric: z.boolean(),
    calibration_day: z.number().int().nullable(),
    gate_shortfalls: z.array(z.string()),
  }),
  sleep: z.object({
    total_min: z.number().int(),
    status: z.string(),
    confidence: z.number(),
    source: z.string(),
    freshness: z.string(),
  }).nullable(),
  energy: z.object({
    estimate: z.number(),
    label: z.string(),
  }).nullable(),
  priority: z.object({
    id: z.string().uuid(),
    text: z.string(),
    component: z.string(),
  }).nullable(),
  decision: z.object({
    id: z.string().uuid(),
    text: z.string(),
    high_impact: z.boolean(),
    action_score: z.number(),
  }).nullable(),
  risks: z.array(z.string()),
  source_freshness: z.record(z.string()),
  is_stale: z.boolean(),
  generated_at: z.string(),
  config_version_id: z.string().uuid(),
  calculation_version: z.string(),
})
export type MorningBriefResponse = z.infer<typeof MorningBriefResponseSchema>

// ── Capture ────────────────────────────────────────────────────────────────────

export const CaptureMeasurementBodySchema = z.object({
  metric_type: z.string(),
  value: z.number(),
  unit: z.string(),
  measured_at: z.string(),
  source: z.string().default('user_manual'),
  confidence: z.number().min(0).max(1).default(0.95),
  metadata: z.record(z.unknown()).optional(),
})
export type CaptureMeasurementBody = z.infer<typeof CaptureMeasurementBodySchema>

export const CaptureSleepBodySchema = z.object({
  local_date: z.string(),
  total_min: z.number().int().positive(),
  rem_min: z.number().int().min(0).nullable().optional(),
  deep_min: z.number().int().min(0).nullable().optional(),
  light_min: z.number().int().min(0).nullable().optional(),
  awakenings: z.number().int().min(0).nullable().optional(),
  source: z.string().default('user_manual'),
  confidence: z.number().min(0).max(1).default(0.80),
  measured_at: z.string(),
})
export type CaptureSleepBody = z.infer<typeof CaptureSleepBodySchema>

export const WorkoutSetSchema = z.object({
  exercise_key: z.string(),
  set_no: z.number().int().positive(),
  reps: z.number().int().positive(),
  weight_kg: z.number().min(0),
  rpe: z.number().min(1).max(10).nullable().optional(),
})
export type WorkoutSet = z.infer<typeof WorkoutSetSchema>

export const CaptureWorkoutBodySchema = z.object({
  local_date: z.string(),
  is_rest_day: z.boolean(),
  session_type: z.enum(['strength', 'running', 'other']).optional(),
  started_at: z.string().optional(),
  sets: z.array(WorkoutSetSchema).optional(),
})
export type CaptureWorkoutBody = z.infer<typeof CaptureWorkoutBodySchema>

// ── Chat ─────────────────────────────────────────────────────────────────────

export const ChatMessageBodySchema = z.object({
  content: z.string().min(1).max(2000),
})
export type ChatMessageBody = z.infer<typeof ChatMessageBodySchema>

export const ChatMessageResponseSchema = z.object({
  message_id: z.string().uuid(),
  content: z.string(),
  context_as_of: z.string(),
  safety: z.object({
    medical_disclaimer: z.boolean(),
    escalated: z.boolean(),
  }),
  evidence_refs: z.array(z.object({
    type: z.string(),
    id: z.string().uuid(),
  })),
})
export type ChatMessageResponse = z.infer<typeof ChatMessageResponseSchema>
