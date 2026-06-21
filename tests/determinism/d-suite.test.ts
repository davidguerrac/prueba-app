/**
 * Determinism Acceptance Suite — D1–D13
 *
 * These tests are PURE: they import packages/scoring directly,
 * call exported functions, and assert byte-equivalent JSON output.
 * No database, no HTTP.
 *
 * Status: SKELETON — implementations added in Sprint 3.
 * Tests are marked as "todo" until packages/scoring is built.
 * CI will run these; they must all pass before Sprint 3 closes.
 */

import { describe, it, expect } from 'vitest'

// Sprint 3 will replace these stubs with real imports:
// import { computeIri, evaluateDecisionEngine, evaluateCalibrationGate, deriveIriMode, ... } from '@athleteos/scoring'
// import { SeasonWeightsSchema } from '@athleteos/types'

describe('D1 — Same snapshot + config + rule version', () => {
  it.todo('produces byte-equivalent canonical IRI JSON on repeated calls')
})

describe('D2 — Input order shuffled', () => {
  it.todo('produces identical IRI output regardless of input array order')
})

describe('D3 — Duplicate ingestion event', () => {
  it.todo('idempotency key blocks second domain row creation')
})

describe('D4 — Missing component value', () => {
  it.todo('returns score=50 and confidence_contribution=0 (not zero score)')
})

describe('D5 — Tie-break sequences', () => {
  it.todo('all five tie-break keys produce a stable single winner')
})

describe('D6 — Every derived number traces to inputs', () => {
  it.todo('inputs_snapshot contains all IDs referenced by derived values')
})

describe('D7 — Calibration mode', () => {
  it.todo('no R1–R5 action emitted; only R6 safety_notice or data-quality nudge')
})

describe('D8 — Confidence below gate threshold', () => {
  it.todo('action suppressed entirely (not just label changed) when confidence < rule.confidence_required')
})

describe('D9 — Health veto active', () => {
  it.todo('R6 overrides floor rules; all non-health candidates rejected')
})

describe('D10 — Claude unavailable', () => {
  it.todo('template narrative returned; canonical weekly_report.summary JSON unchanged')
})

describe('D11 — Season weights sum ≠ 1.000', () => {
  it.todo('computation throws INVALID_SEASON_WEIGHTS; no silent normalization')
})

describe('D12 — Revision supersession', () => {
  it.todo('active revision count = 1 per natural key after any number of supersessions')
})

describe('D13 — calibration_gate_completed_at set-once', () => {
  it.todo('gate timestamp is set on first pass; subsequent passes do not overwrite')
})
