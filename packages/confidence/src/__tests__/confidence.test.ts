import { describe, it, expect } from 'vitest'
import {
  validityFactor,
  completenessFactor,
  freshnessFactor,
  protocolFactor,
  effectiveConfidence,
  aggregateConfidence,
  decisionConfidence,
  reportConfidence,
} from '../index.js'

const reading = (overrides?: Partial<{ value: number | null; confidence: number; source: string }>) => ({
  value: 78.5,
  source: 'user_manual',
  confidence: 0.95,
  measured_at: new Date().toISOString(),
  ...overrides,
})

describe('validityFactor', () => {
  it('returns 1 for valid reading', () => expect(validityFactor(reading())).toBe(1))
  it('returns 0 for null value', () => expect(validityFactor(reading({ value: null }))).toBe(0))
  it('returns 0 for zero confidence', () => expect(validityFactor(reading({ confidence: 0 }))).toBe(0))
})

describe('completenessFactor', () => {
  it('returns 1 when all required fields present', () =>
    expect(completenessFactor({ requiredFields: ['a', 'b'], presentFields: ['a', 'b', 'c'] })).toBe(1))
  it('returns 0.5 when half present', () =>
    expect(completenessFactor({ requiredFields: ['a', 'b'], presentFields: ['a'] })).toBe(0.5))
  it('returns 1 when no required fields', () =>
    expect(completenessFactor({ requiredFields: [], presentFields: [] })).toBe(1))
})

describe('freshnessFactor', () => {
  it('returns 1 at age 0', () => expect(freshnessFactor(0, 'sleep')).toBe(1))
  it('returns 0.5 at or beyond half-life', () => {
    expect(freshnessFactor(12, 'sleep')).toBe(0.5)
    expect(freshnessFactor(24, 'sleep')).toBe(0.5)
  })
  it('returns interpolated value before half-life', () => {
    expect(freshnessFactor(6, 'sleep')).toBeCloseTo(0.75)
  })
})

describe('protocolFactor', () => {
  it('returns 1 when protocols match', () => expect(protocolFactor('dexa', 'dexa')).toBe(1))
  it('returns 1 when no prior', () => expect(protocolFactor('dexa', null)).toBe(1))
  it('returns 0.85 when protocols differ', () => expect(protocolFactor('dexa', 'caliper')).toBe(0.85))
})

describe('effectiveConfidence', () => {
  it('returns 0 for invalid reading', () => {
    const r = reading({ value: null })
    expect(effectiveConfidence(r, { requiredFields: [], presentFields: [] }, 0, 'sleep', null)).toBe(0)
  })
  it('computes product of all factors', () => {
    const r = reading({ confidence: 1.0 })
    const result = effectiveConfidence(
      r,
      { requiredFields: ['a'], presentFields: ['a'] },
      0, 'sleep', null,
    )
    expect(result).toBeCloseTo(1.0)
  })
})

describe('aggregateConfidence', () => {
  it('returns 0 for empty array', () => expect(aggregateConfidence([])).toBe(0))
  it('handles uniform confidences', () => {
    const features = [{ confidence: 0.8, weight: 1 }, { confidence: 0.8, weight: 1 }]
    expect(aggregateConfidence(features)).toBeCloseTo(0.8)
  })
  it('penalises low outlier', () => {
    const features = [{ confidence: 1.0, weight: 1 }, { confidence: 0.2, weight: 1 }]
    const result = aggregateConfidence(features)
    expect(result).toBeLessThan(0.6)
  })
})

describe('decisionConfidence', () => {
  it('returns 0 for empty inputs', () => expect(decisionConfidence([])).toBe(0))
  it('returns minimum confidence', () => {
    expect(decisionConfidence([reading({ confidence: 0.9 }), reading({ confidence: 0.7 })])).toBe(0.7)
  })
})

describe('reportConfidence', () => {
  it('returns 0 for zero total days', () => expect(reportConfidence({ totalDays: 0, daysWithData: 0, avgConfidenceOnDataDays: 0.9 })).toBe(0))
  it('computes coverage × avg confidence', () => {
    expect(reportConfidence({ totalDays: 7, daysWithData: 7, avgConfidenceOnDataDays: 0.85 })).toBeCloseTo(0.85)
    expect(reportConfidence({ totalDays: 7, daysWithData: 4, avgConfidenceOnDataDays: 1.0 })).toBeCloseTo(4 / 7)
  })
})
