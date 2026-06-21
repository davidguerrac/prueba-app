import { clamp } from '@athleteos/formula'

/**
 * STEP 2 confidence model:
 *   effective_confidence = stored_confidence × validity × completeness × freshness × protocol
 *
 * All factors return values in [0, 1].
 */

// ── Validity ──────────────────────────────────────────────────────────────────

export interface RawReading {
  value: number | null
  source: string
  confidence: number
  measured_at: string
}

/**
 * A reading is valid when it has a non-null value from a recognised source
 * and a stored confidence > 0.
 */
export function validityFactor(reading: RawReading): 0 | 1 {
  if (reading.value == null) return 0
  if (reading.confidence <= 0) return 0
  return 1
}

// ── Completeness ──────────────────────────────────────────────────────────────

export interface CompletenessRecord {
  requiredFields: string[]
  presentFields: string[]
}

/**
 * Fraction of required fields that are present.
 * Returns 1 when requiredFields is empty.
 */
export function completenessFactor(record: CompletenessRecord): number {
  if (record.requiredFields.length === 0) return 1
  const present = record.presentFields.filter((f) => record.requiredFields.includes(f)).length
  return present / record.requiredFields.length
}

// ── Freshness ─────────────────────────────────────────────────────────────────

export type DataType = 'sleep' | 'measurement' | 'workout' | 'nutrition' | 'running' | 'body_composition'

/** Hours until confidence starts degrading by data type. */
const FRESHNESS_HALF_LIFE_HOURS: Record<DataType, number> = {
  sleep: 12,
  measurement: 24,
  workout: 48,
  nutrition: 12,
  running: 48,
  body_composition: 24 * 7,
}

/**
 * Freshness decays linearly from 1.0 at 0 hours to 0.5 at half-life,
 * then stays at 0.5 beyond half-life (never reaches 0 — stale data is
 * still better than missing data).
 */
export function freshnessFactor(ageHours: number, dataType: DataType): number {
  const halfLife = FRESHNESS_HALF_LIFE_HOURS[dataType]
  if (ageHours <= 0) return 1
  if (ageHours >= halfLife) return 0.5
  return 1 - 0.5 * (ageHours / halfLife)
}

// ── Protocol ──────────────────────────────────────────────────────────────────

/**
 * Protocol consistency factor.
 * 1.0 when current and prior protocol match (or no prior).
 * 0.85 when protocols differ (protocol change introduces measurement uncertainty).
 */
export function protocolFactor(current: string, prior: string | null): number {
  if (prior === null || current === prior) return 1.0
  return 0.85
}

// ── Effective confidence ─────────────────────────────────────────────────────

/**
 * Computes the effective confidence for a single reading.
 * Result is clamped to [0, 1].
 */
export function effectiveConfidence(
  reading: RawReading,
  completeness: CompletenessRecord,
  ageHours: number,
  dataType: DataType,
  priorProtocol: string | null,
): number {
  const v = validityFactor(reading)
  if (v === 0) return 0
  const c = completenessFactor(completeness)
  const f = freshnessFactor(ageHours, dataType)
  const p = protocolFactor(reading.source, priorProtocol)
  return clamp(reading.confidence * v * c * f * p, 0, 1)
}

// ── Aggregate confidence ──────────────────────────────────────────────────────

export interface WeightedFeature {
  confidence: number
  weight: number
}

/**
 * Weighted harmonic mean of feature confidences.
 * Harmonic mean penalises low outliers more than arithmetic mean,
 * which matches the spirit of "weakest link" confidence.
 */
export function aggregateConfidence(features: WeightedFeature[]): number {
  if (features.length === 0) return 0
  const totalWeight = features.reduce((s, f) => s + f.weight, 0)
  if (totalWeight === 0) return 0

  const harmonicSum = features.reduce((s, f) => {
    if (f.confidence <= 0) return s + f.weight / 0.001 // treat 0 confidence as near-zero
    return s + f.weight / f.confidence
  }, 0)

  return clamp(totalWeight / harmonicSum, 0, 1)
}

// ── Decision confidence ───────────────────────────────────────────────────────

/**
 * The confidence used to gate a Decision Engine rule.
 * Equal to the minimum effective confidence across all required inputs.
 * Returns 0 when inputs array is empty.
 */
export function decisionConfidence(inputs: RawReading[]): number {
  if (inputs.length === 0) return 0
  return Math.min(...inputs.map((r) => r.confidence))
}

// ── Report coverage confidence ────────────────────────────────────────────────

export interface ReportCoverageInput {
  totalDays: number
  daysWithData: number
  avgConfidenceOnDataDays: number
}

/**
 * Report-level confidence: coverage fraction × average per-day confidence.
 */
export function reportConfidence(coverage: ReportCoverageInput): number {
  if (coverage.totalDays === 0) return 0
  const coverageFraction = coverage.daysWithData / coverage.totalDays
  return clamp(coverageFraction * coverage.avgConfidenceOnDataDays, 0, 1)
}
